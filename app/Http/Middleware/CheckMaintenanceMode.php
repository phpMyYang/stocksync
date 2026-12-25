<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use App\Models\SystemSetting;
use Closure;
use Illuminate\Http\Request;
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

        $state = SystemSetting::maintenanceState();
        if ($state['enabled']) {
            abort(503, $state['message']);
        }

        return $next($request);
    }
}
