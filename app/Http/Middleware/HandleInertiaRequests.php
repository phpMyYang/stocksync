<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use App\Events\ForceUserLogoutEvent;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $permissions = [];

        if ($user && $user->role === UserRole::STAFF) {
            $user->loadMissing('staffPermissions');
            $perms = $user->staffPermissions;

            $permissions = [
                'can_access_pos' => (bool) ($perms?->can_access_pos ?? false),
                'can_release_free_supplies' => (bool) ($perms?->can_release_free_supplies ?? false),
                'can_release_dept_requisitions' => (bool) ($perms?->can_release_dept_requisitions ?? false),
                'can_encode_dept_requisitions' => (bool) ($perms?->can_encode_dept_requisitions ?? false),
                'can_stock_in' => (bool) ($perms?->can_stock_in ?? false),
            ];
        }

        $branding = SystemSetting::branding();

        return [
            ...parent::share($request),
            'appName' => config('app.name', 'StockSync'),
            'schoolName' => $branding['school_name'],
            'schoolLogo' => $branding['school_logo'],
            'turnstileSiteKey' => config('services.turnstile.site_key'),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'contact_number' => ($user->getAttributes()['contact_number'] ?? null),
                    'role' => $user->role?->value,
                    'avatar' => ($user->getAttributes()['avatar'] ?? null),
                    'is_active' => $user->is_active,
                    'email_verified_at' => $user->email_verified_at?->toISOString(),
                ] : null,
                'session_hash' => $user ? ForceUserLogoutEvent::sessionHash($request->session()->getId()) : null,
                'permissions' => $permissions,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
        ];
    }
}
