<?php

namespace App\Actions\Pos;

use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Models\PosSale;
use App\Models\PosSaleItem;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProcessPosSaleAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function execute(array $data, User $cashier): PosSale
    {
        return DB::transaction(function () use ($data, $cashier) {
            /** @var PosShift|null $shift */
            $shift = PosShift::query()
                ->where('user_id', $cashier->id)
                ->where('status', PosShiftStatus::OPEN)
                ->lockForUpdate()
                ->first();

            if (! $shift) {
                throw ValidationException::withMessages([
                    'shift' => 'Please open a POS shift before processing sales.',
                ]);
            }

            // Consolidate duplicate product IDs and sort deterministically to prevent deadlocks
            $qtyByProduct = [];
            foreach ($data['items'] as $row) {
                $pid = $row['product_id'];
                $qtyByProduct[$pid] = ($qtyByProduct[$pid] ?? 0) + (int) $row['quantity'];
            }
            ksort($qtyByProduct);

            $lockedProducts = Product::query()
                ->whereIn('id', array_keys($qtyByProduct))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            $lineItems = [];
            $subtotal = 0.0;

            foreach ($qtyByProduct as $productId => $qty) {
                /** @var Product|null $product */
                $product = $lockedProducts->get($productId);

                if (! $product || ! $product->is_active) {
                    throw ValidationException::withMessages([
                        'items' => 'One of the selected items is no longer active.',
                    ]);
                }

                if ($product->product_type !== ProductType::SCHOOL_SUPPLY_SALE) {
                    throw ValidationException::withMessages([
                        'items' => "{$product->name} is not classified as a School Supply for Sale.",
                    ]);
                }

                if ($product->stock_quantity < $qty) {
                    throw ValidationException::withMessages([
                        'items' => "Insufficient stock for {$product->name}. Available: {$product->stock_quantity}.",
                    ]);
                }

                $unitPrice = (float) $product->selling_price;
                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal = round($subtotal + $lineTotal, 2);

                $lineItems[] = [
                    'product' => $product,
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                    'line_total' => $lineTotal,
                ];
            }

            $tendered = round((float) $data['amount_tendered'], 2);
            if ($tendered < $subtotal) {
                throw ValidationException::withMessages([
                    'amount_tendered' => 'Amount tendered must be at least ₱'.number_format($subtotal, 2).'.',
                ]);
            }

            $change = round($tendered - $subtotal, 2);
            $receiptNumber = $this->ledger->generateReference('POS');

            $sale = PosSale::create([
                'receipt_number' => $receiptNumber,
                'pos_shift_id' => $shift->id,
                'cashier_id' => $cashier->id,
                'school_year_id' => $shift->school_year_id,
                'customer_name' => $data['customer_name'] ?: null,
                'subtotal' => $subtotal,
                'total_amount' => $subtotal,
                'amount_tendered' => $tendered,
                'change_amount' => $change,
                'status' => PosSaleStatus::COMPLETED,
            ]);

            foreach ($lineItems as $line) {
                PosSaleItem::create([
                    'pos_sale_id' => $sale->id,
                    'product_id' => $line['product']->id,
                    'quantity' => $line['quantity'],
                    'unit_price' => $line['unit_price'],
                    'line_total' => $line['line_total'],
                ]);

                $this->ledger->record(
                    productId: $line['product']->id,
                    type: StockMovementType::POS_SALE,
                    quantityChange: -$line['quantity'],
                    actor: $cashier,
                    referenceNumber: $receiptNumber,
                    reference: $sale,
                    remarks: 'POS sale checkout'
                );
            }

            $completedSalesSum = (float) PosSale::query()
                ->where('pos_shift_id', $shift->id)
                ->where('status', PosSaleStatus::COMPLETED)
                ->sum('total_amount');

            $shift->update([
                'expected_cash' => round((float) $shift->opening_cash + $completedSalesSum, 2),
            ]);

            AuditLogger::log(
                'pos',
                'sale_completed',
                "Completed POS sale {$receiptNumber} totaling ₱".number_format($subtotal, 2).'.',
                $sale,
                ['items_count' => count($lineItems), 'total_amount' => $subtotal],
                $cashier
            );

            return $sale->load(['items.product:id,name,sku,unit_of_measure', 'cashier:id,name', 'shift:id,shift_number']);
        });
    }
}
