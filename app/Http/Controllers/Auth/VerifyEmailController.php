<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class VerifyEmailController extends Controller
{
    public function __invoke(Request $request, string $id, string $hash): RedirectResponse
    {
        $user = User::findOrFail($id);

        abort_unless(
            hash_equals(sha1($user->getEmailForVerification()), $hash),
            403,
            'Invalid or expired email verification link.'
        );

        $alreadyVerified = $user->hasVerifiedEmail();

        if (! $alreadyVerified && $user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        if (! $user->is_active) {
            if (Auth::check()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return redirect()
                ->route('login')
                ->with('success', $alreadyVerified ? 'Your email address is already verified.' : 'Email verified successfully!')
                ->with('warning', 'Your account is currently inactive. Please contact your Admin or Operations Head to activate your account.');
        }

        if (Auth::check() && Auth::id() === $user->id) {
            return redirect()
                ->intended(route($user->dashboardRouteName()))
                ->with('success', $alreadyVerified ? 'Your email address is already verified.' : 'Email verified successfully! Welcome to StockSync.');
        }

        return redirect()
            ->route('login')
            ->with('success', $alreadyVerified ? 'Your email address is already verified. You may sign in.' : 'Email verified successfully! You may now sign in.');
    }
}
