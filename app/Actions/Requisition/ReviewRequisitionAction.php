<?php

namespace App\Actions\Requisition;

use App\Enums\RequisitionStatus;
use App\Models\Requisition;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReviewRequisitionAction
{
    public function execute(string $requisitionId, array $data, User $head): Requisition
    {
        return DB::transaction(function () use ($requisitionId, $data, $head) {
            /** @var Requisition $requisition */
            $requisition = Requisition::query()
                ->with(['department:id,name,code', 'items'])
                ->whereKey($requisitionId)
                ->lockForUpdate()
                ->firstOrFail();

            $decision = $data['decision'];

            if ($decision === 'ready_for_pickup') {
                if (! in_array($requisition->status, [RequisitionStatus::APPROVED, RequisitionStatus::PARTIALLY_APPROVED], true)) {
                    throw ValidationException::withMessages([
                        'status' => 'Only approved requests can be marked Ready for Pickup.',
                    ]);
                }

                $requisition->update(['status' => RequisitionStatus::READY_FOR_PICKUP]);

                AuditLogger::log(
                    'requisitions',
                    'marked_ready',
                    "Marked requisition {$requisition->reference_number} Ready for Pickup.",
                    $requisition,
                    [],
                    $head
                );

                return $requisition->fresh();
            }

            if ($requisition->status !== RequisitionStatus::PENDING) {
                throw ValidationException::withMessages([
                    'status' => 'This requisition has already been reviewed.',
                ]);
            }

            if ($decision === 'reject') {
                foreach ($requisition->items as $item) {
                    $item->update(['approved_qty' => 0]);
                }

                $requisition->update([
                    'status' => RequisitionStatus::REJECTED,
                    'reviewed_by' => $head->id,
                    'reviewed_at' => now(),
                    'review_remarks' => $data['review_remarks'] ?? null,
                ]);

                AuditLogger::log(
                    'requisitions',
                    'rejected',
                    "Rejected requisition {$requisition->reference_number} for {$requisition->department->name}.",
                    $requisition,
                    ['review_remarks' => $data['review_remarks'] ?? null],
                    $head
                );

                return $requisition->fresh();
            }

            $approvedMap = collect($data['items'] ?? [])->pluck('approved_qty', 'id');
            $isPartial = false;
            $totalApproved = 0;

            foreach ($requisition->items as $item) {
                $qty = $approvedMap->has($item->id)
                    ? (int) $approvedMap->get($item->id)
                    : (int) $item->requested_qty;

                if ($qty < 0 || $qty > $item->requested_qty) {
                    throw ValidationException::withMessages([
                        'items' => "Approved quantity must be between 0 and {$item->requested_qty}.",
                    ]);
                }

                if ($qty < $item->requested_qty) {
                    $isPartial = true;
                }

                $totalApproved += $qty;
                $item->update(['approved_qty' => $qty]);
            }

            if ($totalApproved === 0) {
                throw ValidationException::withMessages([
                    'items' => 'At least one item must have an approved quantity greater than 0. Use Reject instead.',
                ]);
            }

            $markReady = (bool) ($data['mark_ready'] ?? false);
            $newStatus = $markReady
                ? RequisitionStatus::READY_FOR_PICKUP
                : ($isPartial ? RequisitionStatus::PARTIALLY_APPROVED : RequisitionStatus::APPROVED);

            $requisition->update([
                'status' => $newStatus,
                'reviewed_by' => $head->id,
                'reviewed_at' => now(),
                'review_remarks' => $data['review_remarks'] ?? null,
            ]);

            AuditLogger::log(
                'requisitions',
                $newStatus->value,
                "Reviewed requisition {$requisition->reference_number} ({$newStatus->value}) for {$requisition->department->name}.",
                $requisition,
                ['review_remarks' => $data['review_remarks'] ?? null, 'total_approved_qty' => $totalApproved],
                $head
            );

            return $requisition->fresh();
        });
    }
}
