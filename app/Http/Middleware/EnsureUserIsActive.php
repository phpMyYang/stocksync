<?php

namespace App\Http\Middleware;

use App\Services\AuditLogger;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $attributes = $user?->getAttributes() ?? [];
        $isTrashed = $user !== null
            && array_key_exists($user->getDeletedAtColumn(), $attributes)
            && $user->trashed();

        if ($user && (! $user->is_active || $isTrashed)) {
            $reason = $isTrashed ? 'archived' : 'inactive';
            $channel = ($request->is('api/*') || $request->expectsJson()) ? 'api' : 'web';
            $roleLabel = $user->role?->value ?? (string) $user->role;

            AuditLogger::log(
                'auth',
                'session_revoked_inactive',
                "Terminated active {$channel} session for {$reason} {$roleLabel} account {$user->name} ({$user->email}).",
                $user,
                [
                    'reason' => $reason,
                    'channel' => $channel,
                    'path' => '/'.ltrim($request->path(), '/'),
                ],
                $user
            );

            if ($channel === 'api') {
                return response()->json([
                    'message' => 'Your account is inactive or unauthorized.',
                    'status' => 403,
                ], 403);
            }

            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()
                ->route('login')
                ->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head.');
        }

        return $next($request);
    }
}
