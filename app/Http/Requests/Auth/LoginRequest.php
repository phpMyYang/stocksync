<?php

namespace App\Http\Requests\Auth;

use App\Models\User;
use App\Rules\Turnstile;
use App\Services\AuditLogger;
use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'cf_turnstile_response' => [new Turnstile],
        ];
    }

    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        if (! Auth::attempt($this->only('email', 'password'), $this->boolean('remember'))) {
            RateLimiter::hit($this->throttleKey(), 60);

            $email = Str::lower(trim($this->string('email')->toString()));
            $attemptedUser = User::query()->where('email', $email)->first();

            AuditLogger::log(
                'auth',
                'login_failed',
                "Failed sign-in attempt for {$email}.",
                $attemptedUser,
                ['email' => $email, 'attempts' => RateLimiter::attempts($this->throttleKey())],
                $attemptedUser
            );

            throw ValidationException::withMessages([
                'email' => trans('auth.failed'),
            ]);
        }

        RateLimiter::clear($this->throttleKey());
    }

    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 5)) {
            return;
        }

        event(new Lockout($this));
        $seconds = RateLimiter::availableIn($this->throttleKey());

        $email = Str::lower(trim($this->string('email')->toString()));
        $attemptedUser = User::query()->where('email', $email)->first();

        AuditLogger::log(
            'auth',
            'login_locked_out',
            "Sign-in rate limit triggered for {$email} ({$seconds}s cooldown).",
            $attemptedUser,
            ['email' => $email, 'retry_after_seconds' => $seconds],
            $attemptedUser
        );

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    public function throttleKey(): string
    {
        return Str::transliterate(Str::lower($this->string('email')).'|'.$this->ip());
    }
}
