<?php

namespace App\Actions\Inventory;

use App\Enums\AdjustmentStatus;
use App\Enums\StockMovementType;
use App\Models\StockAdjustment;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReviewStockAdjustmentAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function execute(string $adjustmentId, string $decision, ?string $reviewRemarks, User $reviewer): StockAdjustment
    {
        return DB::transaction(function () use ($adjustmentId, $decision, $reviewRemarks, $reviewer) {
            /** @var StockAdjustment $adjustment */
            $adjustment = StockAdjustment::query()
                ->with('product:id,name,sku')
                ->whereKey($adjustmentId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($adjustment->status !== AdjustmentStatus::PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'This stock adjustment has already been reviewed.',
                ]);
            }

            if ($decision === 'approve') {
                $movementType = $adjustment->quantity_delta > 0
                    ? StockMovementType::ADJUSTMENT_IN
                    : StockMovementType::ADJUSTMENT_OUT;

                $this->ledger->record(
                    productId: $adjustment->product_id,
                    type: $movementType,
                    quantityChange: $adjustment->quantity_delta,
                    actor: $reviewer,
                    referenceNumber: $adjustment->reference_number,
                    reference: $adjustment,
                    remarks: "Approved {$adjustment->adjustment_type->value}: {$adjustment->reason}"
                );

                $adjustment->update([
                    'status' => AdjustmentStatus::APPROVED,
                    'reviewed_by' => $reviewer->id,
                    'review_remarks' => $reviewRemarks,
                    'reviewed_at' => now(),
                ]);

                AuditLogger::log(
                    'inventory',
                    'adjustment_approved',
                    "Approved adjustment {$adjustment->reference_number} ({$adjustment->quantity_delta}) for {$adjustment->product->name}.",
                    $adjustment,
                    ['review_remarks' => $reviewRemarks],
                    $reviewer
                );
            } else {
                $adjustment->update([
                    'status' => AdjustmentStatus::REJECTED,
                    'reviewed_by' => $reviewer->id,
                    'review_remarks' => $reviewRemarks,
                    'reviewed_at' => now(),
                ]);

                AuditLogger::log(
                    'inventory',
                    'adjustment_rejected',
                    "Rejected adjustment {$adjustment->reference_number} for {$adjustment->product->name}.",
                    $adjustment,
                    ['review_remarks' => $reviewRemarks],
                    $reviewer
                );
            }

            return $adjustment->fresh();
        });
    }
}
