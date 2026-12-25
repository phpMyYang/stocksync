<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Rules\Turnstile;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PasswordResetLinkController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('auth/forgot-password', [
            'status' => session('status'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => Str::lower(trim((string) $request->input('email', ''))),
        ]);

        $request->validate([
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255'],
            'cf_turnstile_response' => [new Turnstile],
        ]);

        try {
            $status = Password::sendResetLink($request->only('email'));
        } catch (Throwable $e) {
            Log::error('Password reset email failed: '.$e->getMessage());

            return back()
                ->withInput($request->only('email'))
                ->with('error', 'Failed to send reset email. Please verify your SMTP/mail settings.');
        }

        if ($status === Password::RESET_LINK_SENT) {
            $email = Str::lower(trim($request->string('email')->toString()));
            $target = User::query()->where('email', $email)->first();

            AuditLogger::log(
                'auth',
                'password_reset_requested',
                "Requested password reset link for {$email}.",
                $target,
                ['email' => $email],
                $target
            );
        }

        // Return an identical response regardless of whether the email exists or was recently throttled
        // to prevent account/email enumeration.
        if (in_array($status, [Password::RESET_LINK_SENT, Password::INVALID_USER, Password::RESET_THROTTLED], true)) {
            return redirect()
                ->route('login')
                ->with('success', 'If an account matches that email address, a password reset link has been sent.');
        }

        return back()
            ->withInput($request->only('email'))
            ->with('error', 'Unable to process your password reset request right now. Please try again.');
    }
}
