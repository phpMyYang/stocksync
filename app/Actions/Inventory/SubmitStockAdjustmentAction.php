<?php

namespace App\Actions\Inventory;

use App\Enums\AdjustmentStatus;
use App\Enums\AdjustmentType;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StockAdjustment;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use App\Services\Realtime\RealtimeBroadcaster;

class SubmitStockAdjustmentAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function execute(array $data, User $requester): StockAdjustment
    {
        $product = Product::findOrFail($data['product_id']);
        $type = AdjustmentType::from($data['adjustment_type']);
        $qty = abs((int) $data['quantity']);

        // Damaged, Expired, and Missing always deduct; Audit Variance supports + or -
        $delta = match ($type) {
            AdjustmentType::AUDIT_VARIANCE => ($data['direction'] ?? 'out') === 'in' ? $qty : -$qty,
            default => -$qty,
        };

        $adjustment = StockAdjustment::create([
            'reference_number' => $this->ledger->generateReference('ADJ'),
            'product_id' => $product->id,
            'school_year_id' => SchoolYear::query()->where('is_active', true)->value('id'),
            'requested_by' => $requester->id,
            'adjustment_type' => $type,
            'quantity_delta' => $delta,
            'reason' => $data['reason'],
            'status' => AdjustmentStatus::PENDING,
        ]);

        AuditLogger::log(
            'inventory',
            'adjustment_requested',
            "Submitted {$type->value} adjustment ({$delta}) for {$product->name} [{$adjustment->reference_number}].",
            $adjustment,
            ['reason' => $data['reason']],
            $requester
        );

        if ($requester->isStaff()) {
            $signedDelta = $delta > 0 ? "+{$delta}" : (string) $delta;
            RealtimeBroadcaster::notifyHead(
                type: 'inventory.adjustment_requested',
                title: 'Stock Adjustment Request',
                message: "{$requester->name} submitted a {$type->value} adjustment ({$signedDelta}) for {$product->name} [{$adjustment->reference_number}].",
                severity: 'warning',
                meta: ['reference_number' => $adjustment->reference_number, 'adjustment_id' => $adjustment->id]
            );
        }

        return $adjustment;
    }
}
