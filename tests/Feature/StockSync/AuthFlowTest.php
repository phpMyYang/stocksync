<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Models\SystemSetting;
use App\Models\User;
use App\Notifications\QueuedResetPassword;
use App\Notifications\QueuedVerifyEmail;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\SendQueuedNotifications;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class AuthFlowTest extends TestCase
{
    use RefreshDatabase;

    public function test_active_and_verified_user_goes_straight_to_dashboard(): void
    {
        $user = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('staff.dashboard'));

        $this->assertAuthenticatedAs($user);
    }

    public function test_active_unverified_user_resends_verification_and_returns_to_login(): void
    {
        Notification::fake();

        $user = User::factory()->unverified()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('verification.notice'));

        $this->actingAs($user)->get('/verify-email')->assertOk();

        $this->actingAs($user)
            ->post('/email/verification-notification')
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');

        $this->assertGuest();

        $verifyUrl = null;
        Notification::assertSentTo($user, QueuedVerifyEmail::class, function (QueuedVerifyEmail $notification) use ($user, &$verifyUrl) {
            $verifyUrl = $notification->toMail($user)->actionUrl;

            return true;
        });

        $this->assertNotNull($verifyUrl);

        $this->get($verifyUrl)
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');

        $this->assertTrue($user->fresh()->hasVerifiedEmail());

        // Reusing the same link a second time must be rejected
        $this->get($verifyUrl)
            ->assertRedirect(route('login'))
            ->assertSessionHas('error');
    }

    public function test_verified_inactive_user_stays_on_login_with_warning_toast(): void
    {
        $user = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => false,
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])
            ->assertRedirect(route('login'))
            ->assertSessionHas('warning');

        $this->assertGuest();
    }

    public function test_inactive_unverified_user_goes_to_verify_page_then_login_with_activation_toast(): void
    {
        Notification::fake();

        $user = User::factory()->unverified()->create([
            'role' => UserRole::STAFF,
            'is_active' => false,
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('verification.notice'));

        $this->actingAs($user)
            ->post('/email/verification-notification')
            ->assertRedirect(route('login'))
            ->assertSessionHas('success')
            ->assertSessionHas('warning');

        $this->assertGuest();
        Notification::assertSentTo($user, QueuedVerifyEmail::class);
    }

    public function test_forgot_and_reset_password_redirect_to_login_on_success_and_stay_on_failure(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
        ]);

        // Non-existent emails must return the same generic success redirect (anti-email-enumeration)
        $this->from('/forgot-password')
            ->post('/forgot-password', ['email' => 'missing@stocksync.local'])
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');

        Notification::assertNothingSent();

        $this->post('/forgot-password', ['email' => $user->email])
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');

        Notification::assertSentTo($user, QueuedResetPassword::class, function ($notification) use ($user) {
            $this->from('/reset-password/bad-token')
                ->post('/reset-password', [
                    'token' => 'bad-token',
                    'email' => $user->email,
                    'password' => 'NewSecurePass@2026',
                    'password_confirmation' => 'NewSecurePass@2026',
                ])
                ->assertRedirect('/reset-password/bad-token')
                ->assertSessionHas('error');

            $this->post('/reset-password', [
                'token' => $notification->token,
                'email' => $user->email,
                'password' => 'NewSecurePass@2026',
                'password_confirmation' => 'NewSecurePass@2026',
            ])
                ->assertRedirect(route('login'))
                ->assertSessionHas('success');

            return true;
        });

        $this->assertTrue(Hash::check('NewSecurePass@2026', $user->fresh()->password));
    }

    public function test_turnstile_rule_enforces_token_when_keys_are_configured(): void
    {
        config()->set('services.turnstile.site_key', 'test-site-key');
        config()->set('services.turnstile.secret_key', 'test-secret-key');

        $user = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertSessionHasErrors('cf_turnstile_response');

        Http::fake([
            'https://challenges.cloudflare.com/turnstile/v0/siteverify' => Http::response(['success' => true]),
        ]);

        $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
            'cf_turnstile_response' => 'valid-token',
        ])->assertRedirect(route('head.dashboard'));
    }

    public function test_verification_link_expires_after_one_hour_and_cannot_be_reused_or_superseded(): void
    {
        Notification::fake();

        $user = User::factory()->unverified()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
        ]);

        // 1. Issue Link #1, then issue Link #2 -> Link #1 must immediately become invalid
        $link1 = (new QueuedVerifyEmail)->toMail($user)->actionUrl;
        $link2 = (new QueuedVerifyEmail)->toMail($user)->actionUrl;

        $this->get($link1)
            ->assertRedirect(route('login'))
            ->assertSessionHas('error');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());

        // 2. Link #2 works once
        $this->get($link2)
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');
        $this->assertTrue($user->fresh()->hasVerifiedEmail());

        // 3. Even if account is later unverified within the same hour, old Link #2 still cannot be reused
        $user->refresh()->forceFill(['email_verified_at' => null])->save();
        $this->get($link2)
            ->assertRedirect(route('login'))
            ->assertSessionHas('error');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());

        // 4. Issue Link #3 and travel 61 minutes forward -> must expire
        $link3 = (new QueuedVerifyEmail)->toMail($user)->actionUrl;
        $this->travel(61)->minutes();

        $this->get($link3)
            ->assertRedirect(route('login'))
            ->assertSessionHas('error');
        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_reset_password_email_uses_custom_stocksync_layout_and_branding(): void
    {
        SystemSetting::updateOrCreate(
            ['key' => 'school_name'],
            ['value' => 'Maria Elena Academy', 'group' => 'branding', 'type' => 'string']
        );

        $user = User::factory()->create([
            'name' => 'Juan Head',
            'email' => 'juan.head@stocksync.local',
            'role' => UserRole::HEAD,
            'is_active' => true,
        ]);

        $mail = (new QueuedResetPassword('sample-reset-token-123'))->toMail($user);

        $this->assertSame('Reset Your Password — Maria Elena Academy | StockSync', $mail->subject);
        $this->assertSame(['emails.reset-password', 'emails.reset-password-text'], $mail->view);
        $this->assertStringContainsString('/reset-password/sample-reset-token-123', (string) $mail->actionUrl);

        $html = view($mail->view[0], $mail->viewData)->render();
        $text = view($mail->view[1], $mail->viewData)->render();

        $this->assertStringContainsString('PASSWORD RESET', $html);
        $this->assertStringContainsString('Reset your password', $html);
        $this->assertStringContainsString('Maria Elena Academy', $html);
        $this->assertStringContainsString('Operations Head', $html);
        $this->assertStringContainsString('Juan Head', $html);
        $this->assertStringContainsString('sample-reset-token-123', $html);

        $this->assertStringContainsString('Reset Your Password', $text);
        $this->assertStringContainsString('Maria Elena Academy', $text);
        $this->assertStringContainsString('sample-reset-token-123', $text);
    }

    public function test_auth_emails_are_dispatched_to_queue_worker_with_retry_policy(): void
    {
        Queue::fake();

        $user = User::factory()->unverified()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        $user->sendEmailVerificationNotification();
        Password::sendResetLink(['email' => $user->email]);

        Queue::assertPushed(SendQueuedNotifications::class, function (SendQueuedNotifications $job): bool {
            if (! $job->notification instanceof QueuedVerifyEmail) {
                return false;
            }

            return $job->notification instanceof ShouldQueue
                && $job->notification->tries === 3
                && $job->notification->backoff() === [10, 30, 60];
        });

        Queue::assertPushed(SendQueuedNotifications::class, function (SendQueuedNotifications $job): bool {
            if (! $job->notification instanceof QueuedResetPassword) {
                return false;
            }

            return $job->notification instanceof ShouldQueue
                && $job->notification instanceof ShouldBeEncrypted
                && $job->notification->tries === 3
                && $job->notification->backoff() === [10, 30, 60];
        });

        $verifyNotification = new QueuedVerifyEmail;
        $this->assertTrue($verifyNotification->shouldSend($user, 'mail'));

        $user->forceFill(['email_verified_at' => now()])->save();
        $this->assertFalse($verifyNotification->shouldSend($user->fresh(), 'mail'));
    }
}
