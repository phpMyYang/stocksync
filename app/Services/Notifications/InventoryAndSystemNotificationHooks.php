<?php

namespace App\Services\Notifications;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\FreeSupplyCampaign;
use App\Models\Product;
use App\Models\StaffModulePermission;
use App\Models\StockAdjustment;
use App\Models\SystemSetting;
use App\Services\NotificationCenterService;
use App\Services\NotificationHooksRegistrar;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Queue\Events\JobFailed;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;

class InventoryAndSystemNotificationHooks
{
    public static function register(): void
    {
        self::registerInventoryAndCampaignHooks();
        self::registerAdminAndSystemHooks();
    }

    private static function registerInventoryAndCampaignHooks(): void
    {
        StockAdjustment::created(function (StockAdjustment $adj) {
            if (NotificationHooksRegistrar::enumVal($adj->status) !== 'pending') {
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
            $status = NotificationHooksRegistrar::enumVal($adj->status);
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
}
