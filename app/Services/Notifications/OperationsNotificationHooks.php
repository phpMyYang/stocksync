<?php

namespace App\Services\Notifications;

use App\Enums\UserRole;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Requisition;
use App\Services\NotificationCenterService;
use App\Services\NotificationHooksRegistrar;
use App\Services\Realtime\RealtimeBroadcaster;

class OperationsNotificationHooks
{
    public static function register(): void
    {
        self::registerRequisitionHooks();
        self::registerPosHooks();
    }

    private static function registerRequisitionHooks(): void
    {
        Requisition::created(function (Requisition $req) {
            if (NotificationHooksRegistrar::enumVal($req->status) !== 'pending') {
                return;
            }
            $req->loadMissing('department:id,name');
            NotificationCenterService::notifyRole(UserRole::HEAD, [
                'category' => 'requisition',
                'tone' => 'amber',
                'icon' => 'requisition',
                'title_key' => 'notif.head.req_title',
                'title_params' => ['ref' => $req->reference_number],
                'body_key' => 'notif.head.req_body',
                'body_params' => [
                    'dept' => $req->department?->name ?? 'Department',
                    'requester' => $req->requester_name,
                ],
                'href' => '/head/requisitions?status=pending&search='.urlencode($req->reference_number),
            ]);
        });

        Requisition::updated(function (Requisition $req) {
            if (! $req->wasChanged('status')) {
                return;
            }
            $status = NotificationHooksRegistrar::enumVal($req->status);
            $req->load(['department:id,name', 'encoder:id,name,role,is_active']);
            $deptName = $req->department?->name ?? 'Department';
            $staffHref = '/staff/requisitions?search='.urlencode($req->reference_number);

            if (in_array($status, ['approved', 'partially_approved', 'ready_for_pickup'], true)) {
                $notifiedReleasers = NotificationCenterService::notifyStaffWithPermission('can_release_dept_requisitions', [
                    'category' => 'requisition',
                    'tone' => 'emerald',
                    'icon' => 'requisition',
                    'title_key' => 'notif.staff.req_ready_title',
                    'title_params' => ['ref' => $req->reference_number],
                    'body_key' => 'notif.staff.req_ready_body',
                    'body_params' => [
                        'dept' => $deptName,
                        'requester' => $req->requester_name,
                    ],
                    'href' => $staffHref,
                ]);

                foreach ($notifiedReleasers as $staffId) {
                    RealtimeBroadcaster::notifyStaff(
                        userId: $staffId,
                        type: 'requisition.ready',
                        title: "Ready for Pickup: {$req->reference_number}",
                        message: "{$deptName} · Approved for {$req->requester_name}.",
                        severity: 'success',
                        meta: ['reference_number' => $req->reference_number]
                    );
                }

                // Also alert the walk-in encoder if they don't already have release permission
                $encoder = $req->encoder;
                if (
                    $encoder
                    && $encoder->is_active
                    && $encoder->role === UserRole::STAFF
                    && ! in_array((string) $encoder->id, $notifiedReleasers, true)
                ) {
                    NotificationCenterService::notifyUsers([$encoder->id], [
                        'category' => 'requisition',
                        'tone' => 'emerald',
                        'icon' => 'requisition',
                        'title_key' => 'notif.staff.walkin_approved_title',
                        'title_params' => ['ref' => $req->reference_number],
                        'body_key' => 'notif.staff.walkin_approved_body',
                        'body_params' => [
                            'dept' => $deptName,
                            'requester' => $req->requester_name,
                        ],
                        'href' => $staffHref,
                    ]);

                    RealtimeBroadcaster::notifyStaff(
                        userId: (string) $encoder->id,
                        type: 'requisition.walkin_approved',
                        title: "Walk-In Request Approved: {$req->reference_number}",
                        message: "{$deptName} ({$req->requester_name}) was approved by Head.",
                        severity: 'success',
                        meta: ['reference_number' => $req->reference_number]
                    );
                }
            } elseif ($status === 'rejected') {
                $encoder = $req->encoder;
                if ($encoder && $encoder->is_active && $encoder->role === UserRole::STAFF) {
                    NotificationCenterService::notifyUsers([$encoder->id], [
                        'category' => 'requisition',
                        'tone' => 'rose',
                        'icon' => 'requisition',
                        'title_key' => 'notif.staff.walkin_rejected_title',
                        'title_params' => ['ref' => $req->reference_number],
                        'body_key' => 'notif.staff.walkin_rejected_body',
                        'body_params' => [
                            'dept' => $deptName,
                            'remarks' => $req->review_remarks ?: 'Rejected by Operations Head',
                        ],
                        'href' => $staffHref,
                    ]);

                    RealtimeBroadcaster::notifyStaff(
                        userId: (string) $encoder->id,
                        type: 'requisition.walkin_rejected',
                        title: "Walk-In Request Rejected: {$req->reference_number}",
                        message: "{$deptName} · ".($req->review_remarks ?: 'Rejected by Operations Head.'),
                        severity: 'warning',
                        meta: ['reference_number' => $req->reference_number]
                    );
                }
            } elseif ($status === 'released') {
                NotificationCenterService::notifyRole(UserRole::HEAD, [
                    'category' => 'requisition',
                    'tone' => 'emerald',
                    'icon' => 'requisition',
                    'title_key' => 'notif.head.req_released_title',
                    'title_params' => ['ref' => $req->reference_number],
                    'body_key' => 'notif.head.req_released_body',
                    'body_params' => [
                        'dept' => $deptName,
                        'receiver' => $req->received_by_name ?: $req->requester_name,
                    ],
                    'href' => '/head/requisitions?status=released&search='.urlencode($req->reference_number),
                ]);
            }
        });
    }

    private static function registerPosHooks(): void
    {
        PosVoidRequest::created(function (PosVoidRequest $vr) {
            $status = NotificationHooksRegistrar::enumVal($vr->status);
            if (! in_array($status, ['pending', 'approved'], true)) {
                return;
            }

            $vr->loadMissing([
                'sale:id,receipt_number,total_amount',
                'requester:id,name,role,is_active',
                'approver:id,name',
            ]);
            $receipt = $vr->sale?->receipt_number ?? '-';
            $amount = '₱'.number_format((float) ($vr->sale?->total_amount ?? 0), 2);

            if ($status === 'pending') {
                NotificationCenterService::notifyRole(UserRole::HEAD, [
                    'category' => 'pos',
                    'tone' => 'rose',
                    'icon' => 'void',
                    'title_key' => 'notif.head.void_title',
                    'title_params' => ['receipt' => $receipt],
                    'body_key' => 'notif.head.void_body',
                    'body_params' => [
                        'name' => $vr->requester?->name ?? 'Staff',
                        'amount' => $amount,
                    ],
                    'href' => '/head/pos?tab=voids&status=pending&search='.urlencode($receipt),
                ]);
            } else {
                NotificationCenterService::notifyRole(UserRole::HEAD, [
                    'category' => 'pos',
                    'tone' => 'amber',
                    'icon' => 'void',
                    'title_key' => 'notif.head.void_override_title',
                    'title_params' => ['receipt' => $receipt],
                    'body_key' => 'notif.head.void_override_body',
                    'body_params' => [
                        'name' => $vr->requester?->name ?? 'Staff',
                        'approver' => $vr->approver?->name ?? 'Operations Head',
                        'amount' => $amount,
                    ],
                    'href' => '/head/pos?tab=sales&status=voided&search='.urlencode($receipt),
                ]);
            }
        });

        PosVoidRequest::updated(function (PosVoidRequest $vr) {
            if (! $vr->wasChanged('status')) {
                return;
            }
            $status = NotificationHooksRegistrar::enumVal($vr->status);
            if (! in_array($status, ['approved', 'rejected'], true)) {
                return;
            }
            $vr->load(['sale:id,receipt_number,total_amount', 'requester:id,name,role,is_active']);
            if ($vr->requester?->role !== UserRole::STAFF || ! $vr->requester->is_active) {
                return;
            }

            $isApproved = $status === 'approved';
            $receipt = $vr->sale?->receipt_number ?? '-';
            $amount = '₱'.number_format((float) ($vr->sale?->total_amount ?? 0), 2);
            $saleStatus = $isApproved ? 'voided' : 'completed';

            NotificationCenterService::notifyUsers([$vr->requester->id], [
                'category' => 'pos',
                'tone' => $isApproved ? 'emerald' : 'rose',
                'icon' => 'void',
                'title_key' => $isApproved
                    ? 'notif.staff.void_approved_title'
                    : 'notif.staff.void_rejected_title',
                'title_params' => ['receipt' => $receipt],
                'body_key' => $isApproved
                    ? 'notif.staff.void_approved_body'
                    : 'notif.staff.void_rejected_body',
                'body_params' => [
                    'amount' => $amount,
                ],
                'href' => '/staff/shifts?sale_status='.$saleStatus.'&sale_search='.urlencode($receipt),
            ]);

            RealtimeBroadcaster::notifyStaff(
                userId: (string) $vr->requester->id,
                type: $isApproved ? 'pos.void_approved' : 'pos.void_rejected',
                title: $isApproved
                    ? "Void Approved: {$receipt}"
                    : "Void Rejected: {$receipt}",
                message: $isApproved
                    ? "Operations Head approved your void request ({$amount}). Stock restored."
                    : "Operations Head rejected your void request ({$amount}).",
                severity: $isApproved ? 'success' : 'warning',
                meta: ['receipt_number' => $receipt]
            );
        });

        PosShift::updated(function (PosShift $shift) {
            if (! $shift->wasChanged('status')) {
                return;
            }
            $status = NotificationHooksRegistrar::enumVal($shift->status);
            $shift->load('user:id,name,role,is_active');

            if ($status === 'closed') {
                NotificationCenterService::notifyRole(UserRole::HEAD, [
                    'category' => 'pos',
                    'tone' => 'blue',
                    'icon' => 'shift',
                    'title_key' => 'notif.head.shift_title',
                    'title_params' => ['shift' => $shift->shift_number],
                    'body_key' => 'notif.head.shift_body',
                    'body_params' => [
                        'name' => $shift->user?->name ?? 'Cashier',
                        'amount' => '₱'.number_format((float) ($shift->declared_cash ?? 0), 2),
                    ],
                    'href' => '/head/pos?tab=shifts&status=closed&search='.urlencode($shift->shift_number),
                ]);
            } elseif ($status === 'verified' && $shift->user?->role === UserRole::STAFF && $shift->user->is_active) {
                $amount = '₱'.number_format((float) ($shift->declared_cash ?? $shift->expected_cash ?? 0), 2);
                NotificationCenterService::notifyUsers([$shift->user->id], [
                    'category' => 'pos',
                    'tone' => 'emerald',
                    'icon' => 'shift',
                    'title_key' => 'notif.staff.shift_verified_title',
                    'title_params' => ['shift' => $shift->shift_number],
                    'body_key' => 'notif.staff.shift_verified_body',
                    'body_params' => [
                        'amount' => $amount,
                    ],
                    'href' => '/staff/shifts?shift_status=verified&shift_search='.urlencode($shift->shift_number),
                ]);

                RealtimeBroadcaster::notifyStaff(
                    userId: (string) $shift->user->id,
                    type: 'pos.shift_verified',
                    title: "Shift Verified: {$shift->shift_number}",
                    message: "Operations Head verified your remittance ({$amount}).",
                    severity: 'success',
                    meta: ['shift_number' => $shift->shift_number]
                );
            }
        });
    }
}
