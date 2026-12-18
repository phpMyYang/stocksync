<?php

namespace App\Services\Inventory;

use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class StockLedgerService
{
    public function record(
        string $productId,
        StockMovementType $type,
        int $quantityChange,
        ?User $actor = null,
        ?string $supplierId = null,
        ?float $unitCost = null,
        ?string $referenceNumber = null,
        ?Model $reference = null,
        ?string $remarks = null,
        bool $allowNegative = false
    ): StockMovement {
        if ($quantityChange === 0) {
            throw ValidationException::withMessages([
                'quantity' => 'Stock quantity change cannot be zero.',
            ]);
        }

        $lowStockPayload = null;

        $movement = DB::transaction(function () use (
            $productId,
            $type,
            $quantityChange,
            $actor,
            $supplierId,
            $unitCost,
            $referenceNumber,
            $reference,
            $remarks,
            $allowNegative,
            &$lowStockPayload
        ) {
            /** @var Product $product */
            $product = Product::query()->whereKey($productId)->lockForUpdate()->firstOrFail();

            $before = (int) $product->stock_quantity;
            $after = $before + $quantityChange;

            if (! $allowNegative && $after < 0) {
                throw ValidationException::withMessages([
                    'quantity' => "Insufficient stock for {$product->name}. Available: {$before}, requested change: {$quantityChange}.",
                ]);
            }

            $updates = ['stock_quantity' => $after];
            if ($type === StockMovementType::STOCK_IN && $unitCost !== null) {
                $updates['cost_price'] = $unitCost;
            }

            $product->update($updates);

            if ($quantityChange < 0 && $after <= (int) $product->min_stock_level) {
                $lowStockPayload = [
                    'product_id' => $product->id,
                    'name' => $product->name,
                    'sku' => $product->sku,
                    'remaining' => $after,
                    'min_level' => (int) $product->min_stock_level,
                ];
            }

            $activeSchoolYearId = SchoolYear::query()->where('is_active', true)->value('id');
            $performer = $actor ?? request()->user();

            return StockMovement::create([
                'product_id' => $product->id,
                'school_year_id' => $activeSchoolYearId,
                'supplier_id' => $supplierId,
                'performed_by' => $performer?->id,
                'movement_type' => $type,
                'quantity_change' => $quantityChange,
                'balance_before' => $before,
                'balance_after' => $after,
                'unit_cost' => $unitCost,
                'reference_number' => $referenceNumber,
                'reference_type' => $reference ? $reference::class : null,
                'reference_id' => $reference?->getKey(),
                'remarks' => $remarks,
            ]);
        });

        if ($lowStockPayload !== null) {
            RealtimeBroadcaster::notifyHead(
                type: 'stock.low',
                title: $lowStockPayload['remaining'] === 0 ? 'Out of Stock Alert' : 'Low Stock Alert',
                message: "{$lowStockPayload['name']} ({$lowStockPayload['sku']}) is down to {$lowStockPayload['remaining']} (min: {$lowStockPayload['min_level']}).",
                severity: 'warning',
                meta: $lowStockPayload
            );
        }

        return $movement;
    }

    public function generateReference(string $prefix): string
    {
        return sprintf('%s-%s-%s', strtoupper($prefix), now()->format('Ymd'), strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)));
    }
}
