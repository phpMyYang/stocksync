<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStaffHasPermission
{
    public function handle(Request $request, Closure $next, string ...$permissions): Response
    {
        $user = $request->user();

        if (! $user || ! $user->is_active) {
            abort(403, 'Account inactive.');
        }

        // Head has operational oversight; Admin is strictly blocked from live counter ops
        if ($user->role === UserRole::HEAD) {
            return $next($request);
        }

        if ($user->role !== UserRole::STAFF) {
            abort(403, 'Unauthorized role for this operational module.');
        }

        $user->loadMissing('staffPermissions');
        $perms = $user->staffPermissions;

        if (! $perms) {
            abort(403, 'This module is currently disabled for your account.');
        }

        foreach ($permissions as $permission) {
            if ((bool) ($perms->{$permission} ?? false)) {
                return $next($request);
            }
        }

        abort(403, 'This module is currently disabled for your account.');
    }
}
