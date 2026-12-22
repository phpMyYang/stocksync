<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class EmailVerificationPromptController extends Controller
{
    public function __invoke(Request $request): RedirectResponse|Response
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            if (! $user->is_active) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()
                    ->route('login')
                    ->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
            }

            return redirect()->intended(route($user->dashboardRouteName()));
        }

        return Inertia::render('auth/verify-email', [
            'status' => session('status'),
            'email' => $user->email,
            'isActive' => (bool) $user->is_active,
        ]);
    }
}
