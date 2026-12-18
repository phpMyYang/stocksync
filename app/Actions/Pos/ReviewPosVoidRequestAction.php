<?php

namespace App\Actions\Pos;

use App\Enums\AdjustmentStatus;
use App\Models\PosVoidRequest;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReviewPosVoidRequestAction
{
    public function __construct(private readonly VoidPosSaleAction $voidAction) {}

    public function execute(string $requestId, string $decision, User $head): PosVoidRequest
    {
        return DB::transaction(function () use ($requestId, $decision, $head) {
            /** @var PosVoidRequest $voidReq */
            $voidReq = PosVoidRequest::query()
                ->with(['sale', 'requester'])
                ->whereKey($requestId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($voidReq->status !== AdjustmentStatus::PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'This void request has already been processed.',
                ]);
            }

            if ($decision === 'approve') {
                $this->voidAction->performVoid(
                    saleId: $voidReq->pos_sale_id,
                    reason: $voidReq->reason,
                    requester: $voidReq->requester,
                    approver: $head,
                    existingRequest: $voidReq
                );
            } else {
                $voidReq->update([
                    'status' => AdjustmentStatus::REJECTED,
                    'approved_by' => $head->id,
                    'approved_at' => now(),
                ]);

                AuditLogger::log(
                    'pos',
                    'void_request_rejected',
                    "Rejected POS void request for receipt {$voidReq->sale->receipt_number}.",
                    $voidReq,
                    ['reason' => $voidReq->reason],
                    $head
                );
            }

            return $voidReq->fresh();
        });
    }
}
