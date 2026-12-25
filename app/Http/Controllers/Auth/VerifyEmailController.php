<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class VerifyEmailController extends Controller
{
    public function __invoke(Request $request, string $id, string $hash): RedirectResponse
    {
        $invalidMessage = 'This verification link has expired or has already been used. Please sign in to request a new verification email.';

        if (! $request->hasValidSignature()) {
            return $this->rejectVerification($request, $invalidMessage);
        }

        $token = $request->query('token');
        if (! is_string($token) || $token === '') {
            return $this->rejectVerification($request, $invalidMessage);
        }

        $verifiedUser = DB::transaction(function () use ($id, $hash, $token): ?User {
            $locked = User::query()->whereKey($id)->lockForUpdate()->first();

            if (! $locked) {
                return null;
            }

            if ($locked->hasVerifiedEmail()) {
                return null;
            }

            if (! hash_equals(sha1($locked->getEmailForVerification()), $hash)) {
                return null;
            }

            if (! $locked->hasValidVerificationToken($token)) {
                return null;
            }

            $locked->forceFill([
                'email_verified_at' => now(),
                'email_verification_token' => null,
                'email_verification_expires_at' => null,
            ])->save();

            return $locked;
        });

        if (! $verifiedUser) {
            return $this->rejectVerification($request, $invalidMessage);
        }

        event(new Verified($verifiedUser));

        AuditLogger::log(
            'auth',
            'email_verified',
            "Verified email address for {$verifiedUser->name} ({$verifiedUser->email}).",
            $verifiedUser,
            ['role' => $verifiedUser->role?->value, 'is_active' => (bool) $verifiedUser->is_active],
            $verifiedUser
        );

        if (! $verifiedUser->is_active) {
            if (Auth::check()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return redirect()
                ->route('login')
                ->with('success', 'Email verified successfully!')
                ->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
        }

        if (Auth::check() && Auth::id() === $verifiedUser->id) {
            return redirect()
                ->intended(route($verifiedUser->dashboardRouteName()))
                ->with('success', 'Email verified successfully! Welcome to StockSync.');
        }

        return redirect()
            ->route('login')
            ->with('success', 'Email verified successfully! You may now sign in.');
    }

    private function rejectVerification(Request $request, string $message): RedirectResponse
    {
        $current = $request->user();
        if ($current && $current->is_active && $current->hasVerifiedEmail()) {
            return redirect()
                ->route($current->dashboardRouteName())
                ->with('error', $message);
        }

        return redirect()
            ->route('login')
            ->with('error', $message);
    }
}
