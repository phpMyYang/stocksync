<?php

namespace App\Providers;

use App\Models\PersonalAccessToken;
use App\Models\SystemSetting;
use App\Services\NotificationCenterService;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        NotificationCenterService::registerModelHooks();

        Sanctum::usePersonalAccessTokenModel(PersonalAccessToken::class);
        Model::shouldBeStrict(! app()->isProduction());

        VerifyEmail::createUrlUsing(function (object $notifiable): string {
            $ttlMinutes = max(1, (int) config('auth.verification.expire', 60));
            $params = [
                'id' => $notifiable->getKey(),
                'hash' => sha1($notifiable->getEmailForVerification()),
            ];

            if (method_exists($notifiable, 'issueEmailVerificationToken')) {
                $params['token'] = $notifiable->issueEmailVerificationToken($ttlMinutes);
            }

            return URL::temporarySignedRoute(
                'verification.verify',
                now()->addMinutes($ttlMinutes),
                $params
            );
        });

        VerifyEmail::toMailUsing(function (object $notifiable, string $url): MailMessage {
            $ttlMinutes = max(1, (int) config('auth.verification.expire', 60));
            $context = $this->resolveEmailContext($notifiable);

            return (new MailMessage)
                ->subject("Verify Your Email Address — {$context['schoolName']} | StockSync")
                ->action('Verify Email Address', $url)
                ->view(
                    ['emails.verify-email', 'emails.verify-email-text'],
                    [
                        ...$context,
                        'url' => $url,
                        'ttlMinutes' => $ttlMinutes,
                    ]
                );
        });

        ResetPassword::toMailUsing(function (object $notifiable, string $token): MailMessage {
            $broker = (string) config('auth.defaults.passwords', 'users');
            $ttlMinutes = max(1, (int) config("auth.passwords.{$broker}.expire", 60));
            $url = url(route('password.reset', [
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ], false));
            $context = $this->resolveEmailContext($notifiable);

            return (new MailMessage)
                ->subject("Reset Your Password — {$context['schoolName']} | StockSync")
                ->action('Reset Password', $url)
                ->view(
                    ['emails.reset-password', 'emails.reset-password-text'],
                    [
                        ...$context,
                        'url' => $url,
                        'ttlMinutes' => $ttlMinutes,
                    ]
                );
        });
    }

    /**
     * @return array<string, ?string>
     */
    private function resolveEmailContext(object $notifiable): array
    {
        $branding = Schema::hasTable('system_settings')
            ? SystemSetting::query()
                ->whereIn('key', ['school_name', 'school_logo', 'school_address', 'school_email'])
                ->pluck('value', 'key')
            : collect();

        $schoolName = trim((string) ($branding->get('school_name') ?: 'StockSync Academy'));
        $schoolLogo = trim((string) ($branding->get('school_logo') ?: ''));
        $schoolAddress = trim((string) ($branding->get('school_address') ?: ''));
        $schoolEmail = trim((string) ($branding->get('school_email') ?: ''));

        $schoolLogoPath = null;
        $schoolLogoUrl = null;
        if ($schoolLogo !== '' && Storage::disk('public')->exists($schoolLogo)) {
            $schoolLogoPath = Storage::disk('public')->path($schoolLogo);
            $schoolLogoUrl = url(Storage::url($schoolLogo));
        }

        $rawRole = $notifiable->role ?? null;
        $roleValue = $rawRole instanceof \BackedEnum ? (string) $rawRole->value : (string) $rawRole;
        $roleLabel = match ($roleValue) {
            'admin' => 'System Administrator',
            'head' => 'Operations Head',
            'staff' => 'Store / Inventory Staff',
            default => 'Authorized User',
        };

        return [
            'schoolName' => $schoolName,
            'schoolLogoPath' => $schoolLogoPath,
            'schoolLogoUrl' => $schoolLogoUrl,
            'schoolAddress' => $schoolAddress,
            'schoolEmail' => $schoolEmail,
            'recipientName' => (string) ($notifiable->name ?? 'User'),
            'recipientEmail' => (string) ($notifiable->email ?? ''),
            'roleLabel' => $roleLabel,
        ];
    }
}
