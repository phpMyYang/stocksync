<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\FreeSupplyCampaign;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\StaffModulePermission;
use App\Models\StockAdjustment;
use App\Models\SystemSetting;
use App\Services\Realtime\RealtimeBroadcaster;
use BackedEnum;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;

class NotificationHooksRegistrar
{
    private static ?object $registeredDispatcher = null;

    public static function register(): void
    {
        $dispatcher = Model::getEventDispatcher();
        if ($dispatcher !== null && self::$registeredDispatcher === $dispatcher) {
            return;
        }
        self::$registeredDispatcher = $dispatcher;

        self::registerRequisitionHooks();
        self::registerPosHooks();
        self::registerInventoryAndCampaignHooks();
        self::registerAdminAndSystemHooks();
    }

    private static function registerRequisitionHooks(): void
    {
        Requisition::created(function (Requisition $req) {
            if (self::enumVal($req->status) !== 'pending') {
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
            $status = self::enumVal($req->status);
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
            $status = self::enumVal($vr->status);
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
            $status = self::enumVal($vr->status);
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
            $status = self::enumVal($shift->status);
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

    private static function registerInventoryAndCampaignHooks(): void
    {
        StockAdjustment::created(function (StockAdjustment $adj) {
            if (self::enumVal($adj->status) !== 'pending') {
                return;
            }
            $adj->loadMissing('product:id,name,sku');
            $delta = (int) $adj->quantity_delta;
            NotificationCenterService::notifyRole(UserRole::HEAD, [
                'category' => 'inventory',
                'tone' => 'amber',
                'icon' => 'adjustment',
                'title_key' => 'notif.head.adj_title',
                'title_params' => ['ref' => $adj->reference_number],
                'body_key' => 'notif.head.adj_body',
                'body_params' => [
                    'product' => $adj->product?->name ?? 'Product',
                    'delta' => $delta > 0 ? "+{$delta}" : (string) $delta,
                ],
                'href' => '/head/inventory/adjustments?status=pending&search='.urlencode($adj->reference_number),
            ]);
        });

        StockAdjustment::updated(function (StockAdjustment $adj) {
            if (! $adj->wasChanged('status')) {
                return;
            }
            $status = self::enumVal($adj->status);
            if (! in_array($status, ['approved', 'rejected'], true)) {
                return;
            }
            $adj->load(['product:id,name,sku', 'requester:id,name,role,is_active']);
            if ($adj->requester?->role !== UserRole::STAFF || ! $adj->requester->is_active) {
                return;
            }

            $isApproved = $status === 'approved';
            $signedDelta = ((int) $adj->quantity_delta > 0 ? '+' : '').(int) $adj->quantity_delta;
            $productName = $adj->product?->name ?? 'Product';
            $href = $adj->product?->sku
                ? '/staff/stock-in?search='.urlencode($adj->product->sku)
                : '/staff/stock-in';

            NotificationCenterService::notifyUsers([$adj->requester->id], [
                'category' => 'inventory',
                'tone' => $isApproved ? 'emerald' : 'rose',
                'icon' => 'adjustment',
                'title_key' => $isApproved
                    ? 'notif.staff.adj_approved_title'
                    : 'notif.staff.adj_rejected_title',
                'title_params' => ['ref' => $adj->reference_number],
                'body_key' => 'notif.head.adj_body',
                'body_params' => [
                    'product' => $productName,
                    'delta' => $signedDelta,
                ],
                'href' => $href,
            ]);

            RealtimeBroadcaster::notifyStaff(
                userId: (string) $adj->requester->id,
                type: $isApproved ? 'inventory.adjustment_approved' : 'inventory.adjustment_rejected',
                title: $isApproved
                    ? "Adjustment Approved: {$adj->reference_number}"
                    : "Adjustment Rejected: {$adj->reference_number}",
                message: "{$productName} ({$signedDelta})".($adj->review_remarks ? " — {$adj->review_remarks}" : ''),
                severity: $isApproved ? 'success' : 'warning',
                meta: ['reference_number' => $adj->reference_number]
            );
        });

        Product::updated(function (Product $product) {
            if (! $product->wasChanged('stock_quantity') || ! $product->is_active) {
                return;
            }
            $oldQty = (int) $product->getOriginal('stock_quantity');
            $newQty = (int) $product->stock_quantity;
            $min = (int) $product->min_stock_level;

            if ($newQty >= $oldQty) {
                return;
            }

            $crossedOut = $newQty <= 0 && $oldQty > 0;
            $crossedLow = ! $crossedOut && $newQty <= $min && $oldQty > $min;
            if (! $crossedOut && ! $crossedLow) {
                return;
            }

            $base = [
                'category' => 'inventory',
                'tone' => $crossedOut ? 'rose' : 'amber',
                'icon' => 'stock',
                'title_key' => $crossedOut ? 'notif.stock.out_title' : 'notif.stock.low_title',
                'title_params' => ['name' => $product->name],
                'body_key' => 'notif.stock.body',
                'body_params' => [
                    'sku' => $product->sku,
                    'qty' => $newQty,
                    'min' => $min,
                ],
            ];

            NotificationCenterService::notifyRole(UserRole::HEAD, [
                ...$base,
                'href' => '/head/inventory/products?search='.urlencode($product->sku),
            ]);

            $stockStaffIds = NotificationCenterService::notifyStaffWithPermission('can_stock_in', [
                ...$base,
                'href' => '/staff/stock-in?search='.urlencode($product->sku),
            ]);

            foreach ($stockStaffIds as $staffId) {
                RealtimeBroadcaster::notifyStaff(
                    userId: $staffId,
                    type: $crossedOut ? 'inventory.out_of_stock' : 'inventory.low_stock',
                    title: $crossedOut ? "Out of Stock: {$product->name}" : "Low Stock Alert: {$product->name}",
                    message: "SKU {$product->sku} · On-hand: {$newQty} / Min: {$min}",
                    severity: $crossedOut ? 'error' : 'warning',
                    meta: ['sku' => $product->sku]
                );
            }
        });

        $notifyCampaignActive = function (FreeSupplyCampaign $campaign, bool $reactivated = false): void {
            $grade = $campaign->target_grade_level ?: 'All Grades';
            $staffIds = NotificationCenterService::notifyStaffWithPermission('can_release_free_supplies', [
                'category' => 'free_supplies',
                'tone' => 'violet',
                'icon' => 'gift',
                'title_key' => $reactivated
                    ? 'notif.staff.campaign_reopened_title'
                    : 'notif.staff.campaign_title',
                'title_params' => ['name' => $campaign->name],
                'body_key' => 'notif.staff.campaign_body',
                'body_params' => [
                    'grade' => $grade,
                ],
                'href' => '/staff/free-supplies',
            ]);

            foreach ($staffIds as $staffId) {
                RealtimeBroadcaster::notifyStaff(
                    userId: $staffId,
                    type: $reactivated ? 'free_supplies.campaign_reopened' : 'free_supplies.campaign_created',
                    title: ($reactivated ? 'Free Kit Campaign Active: ' : 'New Free Kit Campaign: ').$campaign->name,
                    message: "Open for claiming · Target: {$grade}",
                    severity: 'info',
                    meta: ['campaign_id' => $campaign->id]
                );
            }
        };

        FreeSupplyCampaign::created(function (FreeSupplyCampaign $campaign) use ($notifyCampaignActive) {
            if (! $campaign->is_active) {
                return;
            }
            $notifyCampaignActive($campaign, false);
        });

        FreeSupplyCampaign::updated(function (FreeSupplyCampaign $campaign) use ($notifyCampaignActive) {
            if (! $campaign->wasChanged('is_active') || ! $campaign->is_active) {
                return;
            }
            $notifyCampaignActive($campaign, true);
        });

        StaffModulePermission::updated(function (StaffModulePermission $perm) {
            NotificationCenterService::notifyUsers([$perm->user_id], [
                'category' => 'permissions',
                'tone' => 'blue',
                'icon' => 'shield',
                'title_key' => 'notif.staff.perms_title',
                'title_params' => [],
                'body_key' => 'notif.staff.perms_body',
                'body_params' => [],
                'href' => '/staff/quick-guide',
            ]);
        });
    }

    private static function registerAdminAndSystemHooks(): void
    {
        SystemSetting::saved(function (SystemSetting $setting) {
            if ($setting->key !== 'maintenance_mode_enabled') {
                return;
            }
            $enabled = filter_var($setting->value, FILTER_VALIDATE_BOOLEAN);
            NotificationCenterService::notifyRole(UserRole::ADMIN, [
                'category' => 'system',
                'tone' => $enabled ? 'amber' : 'emerald',
                'icon' => 'shield',
                'title_key' => $enabled
                    ? 'notif.admin.maint_title'
                    : 'notif.admin.maint_off_title',
                'title_params' => [],
                'body_key' => $enabled
                    ? 'notif.admin.maint_body'
                    : 'notif.admin.maint_off_body',
                'body_params' => [],
                'href' => '/admin/dashboard',
            ]);
        });

        ActivityLog::created(function (ActivityLog $log) {
            $module = strtolower((string) $log->module);
            $action = strtolower((string) $log->action);

            if (str_contains($action, 'maintenance')) {
                return;
            }

            $adminModules = [
                'admin',
                'accounts',
                'core_accounts',
                'backups',
                'database_backup',
                'recycle_bin',
                'settings',
                'system_settings',
                'school_years',
                'security',
                'system',
                'system_maintenance',
                'audit_logs',
            ];
            $isAdminEvent = in_array($module, $adminModules, true)
                || str_contains($action, 'backup')
                || str_contains($action, 'restore')
                || str_contains($action, 'purge')
                || str_contains($action, 'school_year')
                || str_contains($action, 'reset_password');

            if (! $isAdminEvent) {
                return;
            }

            $log->loadMissing('user:id,name');
            $href = match (true) {
                str_contains($module, 'backup') || str_contains($action, 'backup') => '/admin/backups',
                str_contains($module, 'account') => '/admin/accounts',
                str_contains($module, 'recycle') || str_contains($action, 'purge') => '/admin/recycle-bin',
                str_contains($module, 'setting') || str_contains($module, 'school_year') => '/admin/settings',
                str_contains($module, 'audit') => '/admin/audit-logs',
                default => '/admin/audit-logs?search='.urlencode((string) $log->action),
            };

            NotificationCenterService::notifyRole(UserRole::ADMIN, [
                'category' => 'audit',
                'tone' => 'violet',
                'icon' => 'audit',
                'title_key' => 'notif.admin.audit_title',
                'title_params' => [
                    'module' => $log->module,
                    'action' => $log->action,
                ],
                'body_key' => 'notif.admin.audit_body',
                'body_params' => [
                    'actor' => $log->user?->name ?? 'System',
                    'desc' => $log->description,
                ],
                'href' => $href,
            ]);
        });

        Queue::failing(function (JobFailed $event) {
            $failedCount = Schema::hasTable('failed_jobs')
                ? max(1, (int) DB::table('failed_jobs')->count())
                : 1;

            NotificationCenterService::notifyRole(UserRole::ADMIN, [
                'category' => 'system',
                'tone' => 'rose',
                'icon' => 'alert',
                'title_key' => 'notif.admin.failed_jobs_title',
                'title_params' => ['count' => $failedCount],
                'body_key' => 'notif.admin.failed_jobs_body',
                'body_params' => [],
                'href' => '/admin/dashboard',
            ]);
        });
    }

    private static function enumVal(mixed $value): string
    {
        return $value instanceof BackedEnum ? (string) $value->value : (string) $value;
    }
}
