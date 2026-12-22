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
                ->whereIn('key', [
                    'school_name',
                    'school_logo',
                    'receipt_header',
                    'school_address',
                    'school_mobile',
                    'school_telephone',
                    'school_email',
                    'social_facebook',
                    'social_instagram',
                    'social_whatsapp',
                ])
                ->pluck('value', 'key')
            : collect();

        $activeSchoolYear = Schema::hasTable('school_years')
            ? SchoolYear::query()->where('is_active', true)->value('name')
            : null;

        return Inertia::render('public/landing', [
            'branding' => [
                'school_name' => $settings->get('school_name') ?: 'StockSync Academy',
                'school_logo' => $settings->get('school_logo') ?: null,
                'receipt_header' => $settings->get('receipt_header') ?: 'Unified School Inventory, POS & Supply Releasing',
            ],
            'contact' => [
                'address' => $settings->get('school_address') ?: 'Supply & Logistics Office, Main Campus, Rodriguez, Rizal, Philippines',
                'mobile' => $settings->get('school_mobile') ?: '+63 917 000 0000',
                'telephone' => $settings->get('school_telephone') ?: '(02) 8123-4567',
                'email' => $settings->get('school_email') ?: 'supplies@stocksync.local',
                'facebook' => $settings->get('social_facebook') ?: 'https://facebook.com',
                'instagram' => $settings->get('social_instagram') ?: 'https://instagram.com',
                'whatsapp' => $settings->get('social_whatsapp') ?: 'https://wa.me/639170000000',
            ],
            'activeSchoolYear' => $activeSchoolYear,
            'dashboardUrl' => $dashboardUrl,
        ]);
    }
}
