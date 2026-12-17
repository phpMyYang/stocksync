<?php

use App\Enums\UserRole;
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

    // ADMIN ONLY (System Maintainer)
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::get('/dashboard', fn () => Inertia::render('dashboard', [
            'roleTitle' => 'Admin System Maintainer Dashboard',
            'roleDescription' => 'Technical health, security controls, audit trail, backups, and recovery.',
        ]))->name('dashboard');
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
