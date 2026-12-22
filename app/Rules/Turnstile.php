<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class Turnstile implements ValidationRule
{
    public bool $implicit = true;

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        $siteKey = config('services.turnstile.site_key');
        $secret = config('services.turnstile.secret_key');

        if (empty($secret) && empty($siteKey) && app()->environment(['local', 'testing'])) {
            return;
        }

        if (empty($secret)) {
            Log::warning('Turnstile site key is configured without a secret key.');
            $fail('Security verification is misconfigured. Please contact your administrator.');

            return;
        }

        if (empty($value)) {
            $fail('Please complete the security verification.');

            return;
        }

        try {
            $response = Http::timeout(8)->asForm()->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                'secret' => $secret,
                'response' => $value,
                'remoteip' => request()->ip(),
            ]);

            if (! $response->successful() || ! $response->json('success')) {
                $fail('Security verification failed or expired. Please try again.');
            }
        } catch (Throwable $e) {
            Log::warning('Turnstile verification request error: '.$e->getMessage());
            $fail('Unable to reach security verification service. Please try again.');
        }
    }
}
