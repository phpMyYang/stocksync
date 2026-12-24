<?php

namespace App\Actions\Inventory;

use App\Enums\StockMovementType;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;

class RecordStockInAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function execute(array $data, User $actor): StockMovement
    {
        $reference = ! empty($data['reference_number'])
            ? trim($data['reference_number'])
            : $this->ledger->generateReference('STK');

        $movement = $this->ledger->record(
            productId: $data['product_id'],
            type: StockMovementType::STOCK_IN,
            quantityChange: abs((int) $data['quantity']),
            actor: $actor,
            supplierId: ! empty($data['supplier_id']) ? $data['supplier_id'] : null,
            unitCost: isset($data['unit_cost']) && $data['unit_cost'] !== '' ? (float) $data['unit_cost'] : null,
            referenceNumber: $reference,
            remarks: $data['remarks'] ?? null
        );

        $movement->load('product:id,name,sku');

        AuditLogger::log(
            'inventory',
            'stock_in',
            "Stocked in +{$movement->quantity_change} of {$movement->product->name} ({$movement->product->sku}) [Ref: {$reference}].",
            $movement,
            [
                'balance_before' => $movement->balance_before,
                'balance_after' => $movement->balance_after,
            ],
            $actor
        );

        return $movement;
    }
}
