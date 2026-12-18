<?php

use App\Enums\UserRole;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\BackupController;
use App\Http\Controllers\Admin\CoreAccountController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\InspectionController;
use App\Http\Controllers\Admin\RecycleBinController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Head\StaffController;
use App\Http\Controllers\ProfileController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function (Request $request) {
    if (! $request->user()) {
        return redirect()->route('login');
    }

    return match ($request->user()->role) {
        UserRole::ADMIN => redirect()->route('admin.dashboard'),
        UserRole::HEAD => redirect()->route('head.dashboard'),
        default => redirect()->route('staff.dashboard'),
    };
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    // Shared Account Settings
    Route::get('/settings/profile', [ProfileController::class, 'edit'])->name('settings.profile');
    Route::post('/settings/profile', [ProfileController::class, 'update'])->name('settings.profile.update');
    Route::get('/settings/password', [ProfileController::class, 'editPassword'])->name('settings.password');
    Route::put('/settings/password', [ProfileController::class, 'updatePassword'])->name('settings.password.update');

    // ADMIN ONLY (System Maintainer — Technical Maintenance, Security & Recovery)
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/dashboard', [AdminDashboardController::class, 'index'])->name('dashboard');
        Route::post('/maintenance', [AdminDashboardController::class, 'toggleMaintenance'])->name('maintenance.toggle');

        Route::get('/accounts', [CoreAccountController::class, 'index'])->name('accounts.index');
        Route::post('/accounts', [CoreAccountController::class, 'store'])->name('accounts.store');
        Route::patch('/accounts/{account}/toggle-status', [CoreAccountController::class, 'toggleStatus'])->name('accounts.toggle-status');
        Route::put('/accounts/{account}/reset-password', [CoreAccountController::class, 'resetPassword'])->name('accounts.reset-password');
        Route::delete('/accounts/{account}', [CoreAccountController::class, 'destroy'])->name('accounts.destroy');

        Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
        Route::post('/settings', [SettingsController::class, 'update'])->name('settings.update');
        Route::post('/school-years', [SettingsController::class, 'storeSchoolYear'])->name('school-years.store');
        Route::patch('/school-years/{schoolYear}/activate', [SettingsController::class, 'activateSchoolYear'])->name('school-years.activate');
        Route::patch('/school-years/{schoolYear}/archive', [SettingsController::class, 'archiveSchoolYear'])->name('school-years.archive');

        Route::get('/audit-logs', [AuditLogController::class, 'index'])->name('audit-logs.index');

        Route::get('/backups', [BackupController::class, 'index'])->name('backups.index');
        Route::post('/backups', [BackupController::class, 'store'])->name('backups.store');
        Route::get('/backups/{filename}/download', [BackupController::class, 'download'])->name('backups.download');
        Route::post('/backups/{filename}/restore', [BackupController::class, 'restore'])->name('backups.restore');
        Route::delete('/backups/{filename}', [BackupController::class, 'destroy'])->name('backups.destroy');

        Route::get('/recycle-bin', [RecycleBinController::class, 'index'])->name('recycle-bin.index');
        Route::post('/recycle-bin/{type}/{id}/restore', [RecycleBinController::class, 'restore'])->name('recycle-bin.restore');
        Route::delete('/recycle-bin/{type}/{id}', [RecycleBinController::class, 'forceDelete'])->name('recycle-bin.force-delete');
        Route::post('/recycle-bin/purge-expired', [RecycleBinController::class, 'purgeExpired'])->name('recycle-bin.purge-expired');

        Route::get('/inspection', [InspectionController::class, 'index'])->name('inspection.index');
    });

    // HEAD ONLY (Operations & Staff Permission Matrix)
    Route::middleware('role:head')->prefix('head')->name('head.')->group(function () {
        Route::get('/dashboard', fn () => Inertia::render('dashboard', [
            'roleTitle' => 'Head Operations Dashboard',
            'roleDescription' => 'Inventory control, approvals, POS oversight, and staff module permissions.',
        ]))->name('dashboard');

        Route::get('/staff', [StaffController::class, 'index'])->name('staff.index');
        Route::post('/staff', [StaffController::class, 'store'])->name('staff.store');
        Route::put('/staff/{staff}/permissions', [StaffController::class, 'updatePermissions'])
            ->name('staff.permissions.update');
        Route::patch('/staff/{staff}/toggle-status', [StaffController::class, 'toggleStatus'])
            ->name('staff.toggle-status');
    });

    // STAFF ONLY (Frontliner — Controlled by Head Permission Matrix)
    Route::middleware('role:staff')->prefix('staff')->name('staff.')->group(function () {
        Route::get('/dashboard', fn () => Inertia::render('dashboard', [
            'roleTitle' => 'Staff Operations Dashboard',
            'roleDescription' => 'Your enabled operational modules and daily transaction summary.',
        ]))->name('dashboard');

        Route::get('/quick-guide', fn () => Inertia::render('staff/quick-guide'))->name('quick-guide');
    });
});

require __DIR__.'/auth.php';
