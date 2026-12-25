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

        $clean = static fn (string $key): ?string => ($val = trim((string) $settings->get($key, ''))) !== '' ? $val : null;

        return Inertia::render('public/landing', [
            'branding' => [
                'school_name' => $clean('school_name') ?? 'StockSync Academy',
                'school_logo' => $clean('school_logo'),
                'receipt_header' => $clean('receipt_header'),
            ],
            'contact' => [
                'address' => $clean('school_address'),
                'mobile' => $clean('school_mobile'),
                'telephone' => $clean('school_telephone'),
                'email' => $clean('school_email'),
                'facebook' => $clean('social_facebook'),
                'instagram' => $clean('social_instagram'),
                'whatsapp' => $clean('social_whatsapp'),
            ],
            'activeSchoolYear' => $activeSchoolYear,
            'dashboardUrl' => $dashboardUrl,
        ]);
    }
}
