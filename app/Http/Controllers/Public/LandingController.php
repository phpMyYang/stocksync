<?php

namespace App\Http\Controllers\Public;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $dashboardUrl = match ($user?->role) {
            UserRole::ADMIN => route('admin.dashboard'),
            UserRole::HEAD => route('head.dashboard'),
            UserRole::STAFF => route('staff.dashboard'),
            default => null,
        };

        $settings = Schema::hasTable('system_settings')
            ? SystemSetting::query()
                ->whereIn('key', ['school_name', 'school_logo', 'receipt_header'])
                ->pluck('value', 'key')
            : collect();

        $activeSchoolYear = Schema::hasTable('school_years')
            ? SchoolYear::query()->where('is_active', true)->value('name')
            : null;

        return Inertia::render('public/landing', [
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? 'Unified School Inventory, POS & Supply Releasing',
            ],
            'activeSchoolYear' => $activeSchoolYear,
            'dashboardUrl' => $dashboardUrl,
        ]);
    }
}
