<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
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
        Notification::assertSentTo($user, VerifyEmail::class);

        $verifyUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );

        $this->get($verifyUrl)
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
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
        Notification::assertSentTo($user, VerifyEmail::class);
    }

    public function test_forgot_and_reset_password_redirect_to_login_on_success_and_stay_on_failure(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
        ]);

        $this->from('/forgot-password')
            ->post('/forgot-password', ['email' => 'missing@stocksync.local'])
            ->assertRedirect('/forgot-password')
            ->assertSessionHas('error');

        $this->post('/forgot-password', ['email' => $user->email])
            ->assertRedirect(route('login'))
            ->assertSessionHas('success');

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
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
}
