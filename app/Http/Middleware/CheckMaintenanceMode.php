<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use App\Models\SystemSetting;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->is(
            'up',
            'login',
            'logout',
            'forgot-password',
            'reset-password',
            'reset-password/*',
            'verify-email',
            'verify-email/*',
            'email/verification-notification'
        )) {
            return $next($request);
        }

        $user = $request->user();
        if ($user && $user->role === UserRole::ADMIN) {
            return $next($request);
        }

        if (! Schema::hasTable('system_settings')) {
            return $next($request);
        }

        $enabled = SystemSetting::where('key', 'maintenance_mode_enabled')->value('value') === '1';

        if ($enabled) {
            $message = SystemSetting::where('key', 'maintenance_mode_message')->value('value')
                ?: 'StockSync is currently under scheduled maintenance. Please try again later.';

            abort(503, $message);
        }

        return $next($request);
    }
}
