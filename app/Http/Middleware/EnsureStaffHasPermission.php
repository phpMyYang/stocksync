<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStaffHasPermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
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

        $perms = $user->staffPermissions;

        if (! $perms || ! (bool) ($perms->{$permission} ?? false)) {
            abort(403, 'This module is currently disabled for your account.');
        }

        return $next($request);
    }
}
