<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('auth/login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();
        $request->session()->regenerate();

        $user = $request->user();

        // 1. Unverified (whether Active or Inactive) -> Verification Page
        if (! $user->hasVerifiedEmail()) {
            AuditLogger::log(
                'auth',
                'login_unverified_redirect',
                "{$user->name} ({$user->role->value}) signed in with unverified email and was redirected to verification notice.",
                $user,
                ['role' => $user->role->value, 'is_active' => (bool) $user->is_active],
                $user
            );

            $redirect = redirect()->route('verification.notice');

            if (! $user->is_active) {
                return $redirect->with(
                    'warning',
                    'Your email is not verified yet and your account is currently inactive. Please resend your verification email and contact your Admin or Operations Head to activate your account.'
                );
            }

            return $redirect->with(
                'warning',
                'Your email is not verified yet. Please resend or check your verification link.'
            );
        }

        // 2. Verified + Inactive -> Stay on Login with Sileo toast
        if (! $user->is_active) {
            AuditLogger::log(
                'auth',
                'login_blocked_inactive',
                "Blocked sign-in for inactive {$user->role->value} account {$user->name} ({$user->email}).",
                $user,
                ['role' => $user->role->value, 'email' => $user->email],
                $user
            );

            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()
                ->route('login')
                ->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
        }

        // 3. Verified + Active -> Straight to Dashboard
        AuditLogger::log(
            'auth',
            'login',
            "{$user->name} ({$user->role->value}) signed in.",
            $user,
            ['role' => $user->role->value],
            $user
        );

        return redirect()
            ->intended(route($user->dashboardRouteName()))
            ->with('success', 'Welcome back, '.$user->name.'!');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user) {
            AuditLogger::log(
                'auth',
                'logout',
                "{$user->name} ({$user->role->value}) signed out.",
                $user,
                ['role' => $user->role->value],
                $user
            );
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')->with('info', 'You have been signed out.');
    }
}
