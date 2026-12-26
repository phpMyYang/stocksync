<?php

use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\BackupController;
use App\Http\Controllers\Admin\CoreAccountController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\InspectionController;
use App\Http\Controllers\Admin\RecycleBinController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\GlobalSearchController;
use App\Http\Controllers\Head\ActivityLogController as HeadActivityLogController;
use App\Http\Controllers\Head\CategoryController;
use App\Http\Controllers\Head\DashboardController as HeadDashboardController;
use App\Http\Controllers\Head\DepartmentController;
use App\Http\Controllers\Head\FreeSupplyCampaignController;
use App\Http\Controllers\Head\PosOversightController;
use App\Http\Controllers\Head\ProductController;
use App\Http\Controllers\Head\ReportController;
use App\Http\Controllers\Head\RequisitionController as HeadRequisitionController;
use App\Http\Controllers\Head\StaffController;
use App\Http\Controllers\Head\StockLedgerController;
use App\Http\Controllers\Head\StudentController;
use App\Http\Controllers\Head\SupplierController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PrivateMediaController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\Public\DepartmentPortalController;
use App\Http\Controllers\Public\LandingController;
use App\Http\Controllers\Staff\DashboardController as StaffDashboardController;
use App\Http\Controllers\Staff\FreeSupplyController as StaffFreeSupplyController;
use App\Http\Controllers\Staff\InventoryController as StaffInventoryController;
use App\Http\Controllers\Staff\PosController as StaffPosController;
use App\Http\Controllers\Staff\RequisitionController as StaffRequisitionController;
use App\Http\Controllers\Staff\ShiftLogController as StaffShiftLogController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [LandingController::class, 'index'])->name('home');

// PUBLIC PIN-PROTECTED DEPARTMENT REQUISITION PORTAL (No User Account Required)
Route::prefix('request-supplies')->name('portal.requisitions.')->group(function () {
    Route::get('/', [DepartmentPortalController::class, 'index'])
        ->middleware('throttle:portal-track')
        ->name('index');
    Route::post('/', [DepartmentPortalController::class, 'store'])
        ->middleware('throttle:portal-submit')
        ->name('store');
});

Route::middleware(['auth', 'verified', 'active'])->group(function () {
    // Shared Account Settings
    Route::get('/media/avatar', [PrivateMediaController::class, 'avatar'])->name('media.avatar');
    Route::get('/media/requisitions/{requisition}/signature', [PrivateMediaController::class, 'requisitionSignature'])
        ->name('media.requisitions.signature');
    Route::get('/media/claims/{claim}/signature', [PrivateMediaController::class, 'claimSignature'])
        ->name('media.claims.signature');

    Route::get('/settings/profile', [ProfileController::class, 'edit'])->name('settings.profile');
    Route::post('/settings/profile', [ProfileController::class, 'update'])
        ->middleware('throttle:profile-update')
        ->name('settings.profile.update');
    Route::get('/settings/password', [ProfileController::class, 'editPassword'])->name('settings.password');
    Route::put('/settings/password', [ProfileController::class, 'updatePassword'])
        ->middleware('throttle:account-security')
        ->name('settings.password.update');
    Route::get('/help-center', fn () => Inertia::render('help-center/index'))->name('help-center');
    Route::get('/api/search', GlobalSearchController::class)->middleware('throttle:workspace-search')->name('workspace.search');
    Route::get('/notifications', [NotificationController::class, 'page'])->name('notifications.index');
    Route::get('/api/notifications', [NotificationController::class, 'index'])->middleware('throttle:workspace-notifications')->name('workspace.notifications.index');
    Route::post('/api/notifications/{notification}/read', [NotificationController::class, 'markRead'])->middleware('throttle:workspace-notifications')->name('workspace.notifications.read');
    Route::post('/api/notifications/{notification}/unread', [NotificationController::class, 'markUnread'])->middleware('throttle:workspace-notifications')->name('workspace.notifications.unread');
    Route::post('/api/notifications/read-all', [NotificationController::class, 'markAllRead'])->middleware('throttle:workspace-notifications-bulk')->name('workspace.notifications.read-all');

    // ADMIN ONLY (System Maintainer — Technical Maintenance, Security & Recovery)
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');
        Route::post('/maintenance', [AdminDashboardController::class, 'toggleMaintenance'])->name('maintenance.toggle');
        Route::post('/maintenance/logout-sessions', [AdminDashboardController::class, 'logoutNonAdminSessions'])->name('maintenance.logout-sessions');
        Route::post('/system/clear-cache', [AdminDashboardController::class, 'clearCache'])->name('system.clear-cache');
        Route::post('/system/clear-logs', [AdminDashboardController::class, 'clearLogs'])->name('system.clear-logs');
        Route::post('/failed-jobs/retry-all', [AdminDashboardController::class, 'retryAllFailedJobs'])->name('failed-jobs.retry-all');
        Route::post('/failed-jobs/flush', [AdminDashboardController::class, 'flushFailedJobs'])->name('failed-jobs.flush');
        Route::post('/failed-jobs/{uuid}/retry', [AdminDashboardController::class, 'retryFailedJob'])->name('failed-jobs.retry');
        Route::delete('/failed-jobs/{uuid}', [AdminDashboardController::class, 'deleteFailedJob'])->name('failed-jobs.destroy');

        Route::get('/accounts', [CoreAccountController::class, 'index'])->name('accounts.index');
        Route::post('/accounts', [CoreAccountController::class, 'store'])->name('accounts.store');
        Route::put('/accounts/{account}', [CoreAccountController::class, 'update'])->name('accounts.update');
        Route::patch('/accounts/{account}/toggle-status', [CoreAccountController::class, 'toggleStatus'])->name('accounts.toggle-status');
        Route::put('/accounts/{account}/reset-password', [CoreAccountController::class, 'resetPassword'])->name('accounts.reset-password');
        Route::delete('/accounts/{account}', [CoreAccountController::class, 'destroy'])->name('accounts.destroy');

        Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
        Route::post('/settings', [SettingsController::class, 'update'])->name('settings.update');
        Route::delete('/settings/logo', [SettingsController::class, 'removeLogo'])->name('settings.logo.destroy');
        Route::post('/school-years', [SettingsController::class, 'storeSchoolYear'])->name('school-years.store');
        Route::put('/school-years/{schoolYear}', [SettingsController::class, 'updateSchoolYear'])->name('school-years.update');
        Route::patch('/school-years/{schoolYear}/activate', [SettingsController::class, 'activateSchoolYear'])->name('school-years.activate');
        Route::patch('/school-years/{schoolYear}/archive', [SettingsController::class, 'archiveSchoolYear'])->name('school-years.archive');
        Route::patch('/school-years/{schoolYear}/unarchive', [SettingsController::class, 'unarchiveSchoolYear'])->name('school-years.unarchive');
        Route::delete('/school-years/{schoolYear}', [SettingsController::class, 'destroySchoolYear'])->name('school-years.destroy');

        Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');
        Route::get('/audit-logs/export-csv', [AuditLogController::class, 'exportCsv'])
            ->middleware('throttle:heavy-export')
            ->name('audit-logs.export-csv');
        Route::post('/audit-logs/archive-prune', [AuditLogController::class, 'archiveAndPrune'])
            ->middleware('throttle:account-security')
            ->name('audit-logs.archive-prune');
        Route::get('/audit-logs/archives/{filename}/download', [AuditLogController::class, 'downloadArchive'])->name('audit-logs.archives.download');

        Route::get('/backups', [BackupController::class, 'index'])->name('backups.index');
        Route::post('/backups', [BackupController::class, 'store'])
            ->middleware('throttle:admin-backup-ops')
            ->name('backups.store');
        Route::post('/backups/upload', [BackupController::class, 'upload'])
            ->middleware('throttle:admin-backup-ops')
            ->name('backups.upload');
        Route::get('/backups/{filename}/download', [BackupController::class, 'download'])->name('backups.download');
        Route::post('/backups/{filename}/restore', [BackupController::class, 'restore'])
            ->middleware('throttle:admin-backup-ops')
            ->name('backups.restore');
        Route::delete('/backups/{filename}', [BackupController::class, 'destroy'])->name('backups.destroy');

        Route::get('/recycle-bin', [RecycleBinController::class, 'index'])->name('recycle-bin.index');
        Route::post('/recycle-bin/bulk-restore', [RecycleBinController::class, 'bulkRestore'])->name('recycle-bin.bulk-restore');
        Route::post('/recycle-bin/bulk-purge', [RecycleBinController::class, 'bulkForceDelete'])->middleware('throttle:account-security')->name('recycle-bin.bulk-purge');
        Route::post('/recycle-bin/{type}/{id}/restore', [RecycleBinController::class, 'restore'])->name('recycle-bin.restore');
        Route::delete('/recycle-bin/{type}/{id}', [RecycleBinController::class, 'forceDelete'])->name('recycle-bin.force-delete');
        Route::post('/recycle-bin/purge-expired', [RecycleBinController::class, 'purgeExpired'])->middleware('throttle:account-security')->name('recycle-bin.purge-expired');

        Route::get('/inspection', [InspectionController::class, 'index'])->name('inspection.index');
    });

    // HEAD ONLY (Operations, Inventory, POS Oversight, Departments, Free Supplies, Reports & Staff Matrix)
    Route::middleware('role:head')->prefix('head')->name('head.')->group(function () {
        Route::get('/dashboard', [HeadDashboardController::class, 'index'])->name('dashboard');

        Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('/reports/export-csv', [ReportController::class, 'exportCsv'])
            ->middleware('throttle:heavy-export')
            ->name('reports.export-csv');

        Route::get('/staff', [StaffController::class, 'index'])->name('staff.index');
        Route::post('/staff', [StaffController::class, 'store'])->name('staff.store');
        Route::put('/staff/{staff}/permissions', [StaffController::class, 'updatePermissions'])
            ->name('staff.permissions.update');
        Route::patch('/staff/{staff}/toggle-status', [StaffController::class, 'toggleStatus'])
            ->name('staff.toggle-status');
        Route::put('/staff/{staff}', [StaffController::class, 'update'])->name('staff.update');
        Route::put('/staff/{staff}/reset-password', [StaffController::class, 'resetPassword'])
            ->name('staff.reset-password');
        Route::delete('/staff/{staff}', [StaffController::class, 'destroy'])->name('staff.destroy');

        Route::get('/activity-logs', [HeadActivityLogController::class, 'index'])->name('activity-logs.index');
        Route::get('/activity-logs/export-csv', [HeadActivityLogController::class, 'exportCsv'])
            ->middleware('throttle:heavy-export')
            ->name('activity-logs.export-csv');

        Route::prefix('inventory')->name('inventory.')->group(function () {
            Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
            Route::post('/categories', [CategoryController::class, 'store'])->name('categories.store');
            Route::put('/categories/{category}', [CategoryController::class, 'update'])->name('categories.update');
            Route::delete('/categories/{category}', [CategoryController::class, 'destroy'])->name('categories.destroy');

            Route::get('/suppliers', [SupplierController::class, 'index'])->name('suppliers.index');
            Route::post('/suppliers', [SupplierController::class, 'store'])->name('suppliers.store');
            Route::put('/suppliers/{supplier}', [SupplierController::class, 'update'])->name('suppliers.update');
            Route::delete('/suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('suppliers.destroy');

            Route::get('/products', [ProductController::class, 'index'])->name('products.index');
            Route::post('/products', [ProductController::class, 'store'])->name('products.store');
            Route::post('/products/bulk-archive', [ProductController::class, 'bulkDestroy'])->name('products.bulk-destroy');
            Route::post('/products/{product}', [ProductController::class, 'update'])->name('products.update');
            Route::delete('/products/{product}', [ProductController::class, 'destroy'])->name('products.destroy');
            Route::get('/barcodes', [ProductController::class, 'barcodes'])->name('barcodes.index');

            Route::get('/ledger', [StockLedgerController::class, 'index'])->name('ledger.index');
            Route::post('/stock-in', [StockLedgerController::class, 'stockIn'])->name('stock-in.store');

            Route::get('/adjustments', [StockLedgerController::class, 'adjustments'])->name('adjustments.index');
            Route::post('/adjustments', [StockLedgerController::class, 'storeAdjustment'])->name('adjustments.store');
            Route::post('/adjustments/{adjustment}/review', [StockLedgerController::class, 'reviewAdjustment'])->name('adjustments.review');
        });

        Route::prefix('pos')->name('pos.')->group(function () {
            Route::get('/', [PosOversightController::class, 'index'])->name('index');
            Route::post('/shifts/{shift}/verify', [PosOversightController::class, 'verifyShift'])->name('shifts.verify');
            Route::post('/void-requests/{voidRequest}/review', [PosOversightController::class, 'reviewVoid'])->name('voids.review');
            Route::put('/override-pin', [PosOversightController::class, 'updateOverridePin'])
                ->middleware('throttle:account-security')
                ->name('override-pin.update');
        });

        Route::prefix('departments')->name('departments.')->group(function () {
            Route::get('/', [DepartmentController::class, 'index'])->name('index');
            Route::post('/', [DepartmentController::class, 'store'])->name('store');
            Route::put('/{department}', [DepartmentController::class, 'update'])->name('update');
            Route::post('/{department}/rotate-pin', [DepartmentController::class, 'rotatePin'])->name('rotate-pin');
            Route::post('/{department}/unlock-pin', [DepartmentController::class, 'unlockPin'])->name('unlock-pin');
            Route::delete('/{department}', [DepartmentController::class, 'destroy'])->name('destroy');
        });

        Route::prefix('requisitions')->name('requisitions.')->group(function () {
            Route::get('/', [HeadRequisitionController::class, 'index'])->name('index');
            Route::post('/{requisition}/review', [HeadRequisitionController::class, 'review'])->name('review');
        });

        Route::prefix('students')->name('students.')->group(function () {
            Route::get('/', [StudentController::class, 'index'])->name('index');
            Route::post('/', [StudentController::class, 'store'])->name('store');
            Route::post('/bulk-archive', [StudentController::class, 'bulkDestroy'])->name('bulk-destroy');
            Route::put('/{student}', [StudentController::class, 'update'])->name('update');
            Route::delete('/{student}', [StudentController::class, 'destroy'])->name('destroy');
            Route::post('/import', [StudentController::class, 'importCsv'])
                ->middleware('throttle:heavy-import')
                ->name('import');
            Route::get('/template', [StudentController::class, 'downloadTemplate'])->name('template');
            Route::get('/export-csv', [StudentController::class, 'exportCsv'])
                ->middleware('throttle:heavy-export')
                ->name('export-csv');
            Route::get('/error-report/{filename}', [StudentController::class, 'downloadErrorReport'])->name('error-report');
        });

        Route::prefix('free-supplies')->name('free-supplies.')->group(function () {
            Route::get('/', [FreeSupplyCampaignController::class, 'index'])->name('index');
            Route::post('/', [FreeSupplyCampaignController::class, 'store'])->name('store');
            Route::put('/{campaign}', [FreeSupplyCampaignController::class, 'update'])->name('update');
            Route::get('/{campaign}/claims', [FreeSupplyCampaignController::class, 'claims'])
                ->middleware('throttle:campaign-claims')
                ->name('claims');
            Route::patch('/{campaign}/toggle', [FreeSupplyCampaignController::class, 'toggleActive'])->name('toggle');
            Route::delete('/{campaign}', [FreeSupplyCampaignController::class, 'destroy'])->name('destroy');
        });
    });

    // STAFF ONLY (Frontliner — Controlled by Head Permission Matrix)
    Route::middleware('role:staff')->prefix('staff')->name('staff.')->group(function () {
        Route::get('/dashboard', [StaffDashboardController::class, 'index'])->name('dashboard');

        Route::get('/shifts', [StaffShiftLogController::class, 'index'])->name('shifts.index');
        Route::get('/quick-guide', fn () => Inertia::render('staff/quick-guide'))->name('quick-guide');

        Route::middleware('staff.permission:can_stock_in')->prefix('stock-in')->name('stock-in.')->group(function () {
            Route::get('/', [StaffInventoryController::class, 'index'])->name('index');
            Route::post('/receive', [StaffInventoryController::class, 'stockIn'])->name('receive');
            Route::post('/adjustments', [StaffInventoryController::class, 'requestAdjustment'])->name('adjustments.store');
        });

        Route::middleware('staff.permission:can_access_pos')->prefix('pos')->name('pos.')->group(function () {
            Route::get('/', [StaffPosController::class, 'index'])->name('index');
            Route::post('/shifts/open', [StaffPosController::class, 'openShift'])->name('shifts.open');
            Route::post('/shifts/close', [StaffPosController::class, 'closeShift'])->name('shifts.close');
            Route::post('/checkout', [StaffPosController::class, 'checkout'])->name('checkout');
            Route::post('/sales/{sale}/void', [StaffPosController::class, 'voidSale'])
                ->middleware('throttle:pos-void')
                ->name('sales.void');
        });

        Route::middleware('staff.permission:can_release_dept_requisitions,can_encode_dept_requisitions')
            ->prefix('requisitions')
            ->name('requisitions.')
            ->group(function () {
                Route::get('/', [StaffRequisitionController::class, 'index'])->name('index');
                Route::post('/walk-in', [StaffRequisitionController::class, 'storeWalkIn'])
                    ->middleware('staff.permission:can_encode_dept_requisitions')
                    ->name('walk-in.store');
                Route::post('/{requisition}/release', [StaffRequisitionController::class, 'release'])
                    ->middleware(['staff.permission:can_release_dept_requisitions', 'throttle:requisition-release'])
                    ->name('release');
            });

        Route::middleware('staff.permission:can_release_free_supplies')
            ->prefix('free-supplies')
            ->name('free-supplies.')
            ->group(function () {
                Route::get('/', [StaffFreeSupplyController::class, 'index'])->name('index');
                Route::post('/release', [StaffFreeSupplyController::class, 'release'])->name('release');
            });
    });
});

require __DIR__.'/auth.php';
