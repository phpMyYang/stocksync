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
            $req->loadMissing('department:id,name');

            if (in_array($status, ['approved', 'partially_approved', 'ready_for_pickup'], true)) {
                NotificationCenterService::notifyStaffWithPermission('can_release_dept_requisitions', [
                    'category' => 'requisition',
                    'tone' => 'emerald',
                    'icon' => 'requisition',
                    'title_key' => 'notif.staff.req_ready_title',
                    'title_params' => ['ref' => $req->reference_number],
                    'body_key' => 'notif.staff.req_ready_body',
                    'body_params' => [
                        'dept' => $req->department?->name ?? 'Department',
                        'requester' => $req->requester_name,
                    ],
                    'href' => '/staff/requisitions',
                ]);
            } elseif ($status === 'released') {
                NotificationCenterService::notifyRole(UserRole::HEAD, [
                    'category' => 'requisition',
                    'tone' => 'emerald',
                    'icon' => 'requisition',
                    'title_key' => 'notif.head.req_released_title',
                    'title_params' => ['ref' => $req->reference_number],
                    'body_key' => 'notif.head.req_released_body',
                    'body_params' => [
                        'dept' => $req->department?->name ?? 'Department',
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
                'requester:id,name',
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
            $vr->loadMissing(['sale:id,receipt_number,total_amount', 'requester:id,role']);
            if ($vr->requester?->role !== UserRole::STAFF) {
                return;
            }

            $isApproved = $status === 'approved';
            NotificationCenterService::notifyUsers([$vr->requester->id], [
                'category' => 'pos',
                'tone' => $isApproved ? 'emerald' : 'rose',
                'icon' => 'void',
                'title_key' => $isApproved
                    ? 'notif.staff.void_approved_title'
                    : 'notif.staff.void_rejected_title',
                'title_params' => ['receipt' => $vr->sale?->receipt_number ?? '-'],
                'body_key' => $isApproved
                    ? 'notif.staff.void_approved_body'
                    : 'notif.staff.void_rejected_body',
                'body_params' => [
                    'amount' => '₱'.number_format((float) ($vr->sale?->total_amount ?? 0), 2),
                ],
                'href' => '/staff/shifts',
            ]);
        });

        PosShift::updated(function (PosShift $shift) {
            if (! $shift->wasChanged('status')) {
                return;
            }
            $status = self::enumVal($shift->status);
            $shift->loadMissing('user:id,name,role');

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
            } elseif ($status === 'verified' && $shift->user?->role === UserRole::STAFF) {
                NotificationCenterService::notifyUsers([$shift->user->id], [
                    'category' => 'pos',
                    'tone' => 'emerald',
                    'icon' => 'shift',
                    'title_key' => 'notif.staff.shift_verified_title',
                    'title_params' => ['shift' => $shift->shift_number],
                    'body_key' => 'notif.staff.shift_verified_body',
                    'body_params' => [
                        'amount' => '₱'.number_format((float) ($shift->declared_cash ?? $shift->expected_cash ?? 0), 2),
                    ],
                    'href' => '/staff/shifts',
                ]);
            }
        });
    }

    private static function registerInventoryAndCampaignHooks(): void
    {
        StockAdjustment::created(function (StockAdjustment $adj) {
            if (self::enumVal($adj->status) !== 'pending') {
                return;
            }
            $adj->loadMissing('product:id,name');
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
            $adj->loadMissing(['product:id,name', 'requester:id,role']);
            if ($adj->requester?->role !== UserRole::STAFF) {
                return;
            }

            $isApproved = $status === 'approved';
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
                    'product' => $adj->product?->name ?? 'Product',
                    'delta' => ((int) $adj->quantity_delta > 0 ? '+' : '').(int) $adj->quantity_delta,
                ],
                'href' => '/staff/stock-in',
            ]);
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

            NotificationCenterService::notifyStaffWithPermission('can_stock_in', [
                ...$base,
                'href' => '/staff/stock-in?search='.urlencode($product->sku),
            ]);
        });

        FreeSupplyCampaign::created(function (FreeSupplyCampaign $campaign) {
            if (! $campaign->is_active) {
                return;
            }
            NotificationCenterService::notifyStaffWithPermission('can_release_free_supplies', [
                'category' => 'free_supplies',
                'tone' => 'violet',
                'icon' => 'gift',
                'title_key' => 'notif.staff.campaign_title',
                'title_params' => ['name' => $campaign->name],
                'body_key' => 'notif.staff.campaign_body',
                'body_params' => [
                    'grade' => $campaign->target_grade_level ?: 'All Grades',
                ],
                'href' => '/staff/free-supplies',
            ]);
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
