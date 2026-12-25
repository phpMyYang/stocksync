<?php

namespace App\Providers;

use App\Models\PersonalAccessToken;
use App\Models\SystemSetting;
use App\Services\NotificationCenterService;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Middleware\TrustProxies;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        $this->configureTrustedProxies();
        $this->configureRateLimiting();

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

    private function configureTrustedProxies(): void
    {
        $raw = config('app.trusted_proxies');
        if (! is_string($raw) || trim($raw) === '') {
            return;
        }

        $trimmed = trim($raw);
        $proxies = $trimmed === '*'
            ? '*'
            : array_values(array_filter(array_map('trim', explode(',', $trimmed))));

        if (! empty($proxies)) {
            TrustProxies::at($proxies);
        }
    }

    private function configureRateLimiting(): void
    {
        $userOrIp = static fn (Request $request): string => $request->user()
            ? 'user:'.$request->user()->getAuthIdentifier()
            : 'ip:'.$request->ip();

        // Authentication & Verification (Multi-dimensional: Email + IP / User + IP)
        RateLimiter::for('auth-login', function (Request $request): array {
            $email = Str::lower(trim((string) $request->input('email', '')));
            $ip = (string) $request->ip();

            $limits = [
                Limit::perMinute(30)->by('ip:'.$ip),
            ];

            if ($email !== '') {
                $limits[] = Limit::perMinute(10)->by('acct:'.$email.'|'.$ip);
            }

            return $limits;
        });

        RateLimiter::for('auth-forgot', function (Request $request): array {
            $email = Str::lower(trim((string) $request->input('email', '')));
            $ip = (string) $request->ip();

            $limits = [
                Limit::perMinute(10)->by('ip:'.$ip),
            ];

            if ($email !== '') {
                $limits[] = Limit::perMinute(3)->by('email:'.$email);
            }

            return $limits;
        });

        RateLimiter::for('auth-reset', function (Request $request): array {
            $email = Str::lower(trim((string) $request->input('email', '')));
            $ip = (string) $request->ip();

            $limits = [
                Limit::perMinute(10)->by('ip:'.$ip),
            ];

            if ($email !== '') {
                $limits[] = Limit::perMinute(5)->by('email:'.$email);
            }

            return $limits;
        });

        RateLimiter::for('auth-verify', function (Request $request): array {
            $id = (string) $request->route('id', '');
            $ip = (string) $request->ip();

            return [
                Limit::perMinute(6)->by('id:'.$id.'|'.$ip),
                Limit::perMinute(20)->by('ip:'.$ip),
            ];
        });

        RateLimiter::for('auth-verify-resend', function (Request $request) use ($userOrIp): array {
            return [
                Limit::perMinute(3)->by($userOrIp($request)),
                Limit::perMinute(10)->by('ip:'.$request->ip()),
            ];
        });

        // Public Department Requisition Portal
        RateLimiter::for('portal-track', function (Request $request): array {
            $ip = (string) $request->ip();
            $limits = [
                Limit::perMinute(60)->by('view:'.$ip),
            ];

            if (trim((string) $request->query('ref', '')) !== '') {
                $limits[] = Limit::perMinute(30)->by('ref:'.$ip);
            }

            return $limits;
        });

        RateLimiter::for('portal-submit', function (Request $request): array {
            $deptId = trim((string) $request->input('department_id', ''));
            $ip = (string) $request->ip();

            $limits = [
                Limit::perMinute(20)->by('ip:'.$ip),
            ];

            if ($deptId !== '') {
                $limits[] = Limit::perMinute(10)->by('dept:'.$deptId.'|'.$ip);
            }

            return $limits;
        });

        // Isolated Authenticated Workspace APIs (Zero Bucket Collision)
        RateLimiter::for('workspace-search', fn (Request $request) => Limit::perMinute(60)->by($userOrIp($request)));
        RateLimiter::for('workspace-notifications', fn (Request $request) => Limit::perMinute(90)->by($userOrIp($request)));
        RateLimiter::for('workspace-notifications-bulk', fn (Request $request) => Limit::perMinute(60)->by($userOrIp($request)));
        RateLimiter::for('campaign-claims', fn (Request $request) => Limit::perMinute(60)->by($userOrIp($request)));

        // Account Security & Sensitive Actions
        RateLimiter::for('account-security', fn (Request $request) => Limit::perMinute(5)->by($userOrIp($request).'|'.$request->ip()));
        RateLimiter::for('profile-update', fn (Request $request) => Limit::perMinute(10)->by($userOrIp($request)));

        // Frontliner PIN-Protected Operational Actions
        RateLimiter::for('pos-void', fn (Request $request) => Limit::perMinute(15)->by($userOrIp($request)));
        RateLimiter::for('requisition-release', fn (Request $request) => Limit::perMinute(20)->by($userOrIp($request)));

        // Heavy I/O, Exports, Imports, and Backup/Restore Operations
        RateLimiter::for('heavy-export', fn (Request $request) => Limit::perMinute(15)->by($userOrIp($request)));
        RateLimiter::for('heavy-import', fn (Request $request) => Limit::perMinute(5)->by($userOrIp($request)));
        RateLimiter::for('admin-backup-ops', fn (Request $request) => Limit::perMinute(5)->by($userOrIp($request)));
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
