<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

class EmailVerificationNotificationController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $isInactive = ! $user->is_active;
        $userEmail = $user->email;

        if ($user->hasVerifiedEmail()) {
            if ($isInactive) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()
                    ->route('login')
                    ->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
            }

            return redirect()->intended(route($user->dashboardRouteName()));
        }

        try {
            $user->sendEmailVerificationNotification();
        } catch (Throwable $e) {
            Log::error('Verification email failed: '.$e->getMessage());

            $failed = back()->with('error', 'Unable to send verification email. Please try again or check your SMTP/mail settings.');

            if ($isInactive) {
                $failed->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
            }

            return $failed;
        }

        AuditLogger::log(
            'auth',
            'verification_resent',
            "Requested a new email verification link for {$userEmail}.",
            $user,
            ['email' => $userEmail, 'is_active' => ! $isInactive],
            $user
        );

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $redirect = redirect()
            ->route('login')
            ->with('success', 'Verification link sent to '.$userEmail.'. Please check your inbox.');

        if ($isInactive) {
            $redirect->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
        }

        return $redirect;
    }
}
