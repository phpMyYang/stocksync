<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Events\ForceUserLogoutEvent;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class SingleSessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_single_session_enforcement_revokes_previous_sessions_for_all_roles(): void
    {
        foreach ([UserRole::ADMIN, UserRole::HEAD, UserRole::STAFF] as $role) {
            Event::fake([ForceUserLogoutEvent::class]);

            $user = User::factory()->create([
                'role' => $role,
                'is_active' => true,
                'remember_token' => 'old-remember-token-'.$role->value,
            ]);

            DB::table('sessions')->insert([
                'id' => 'old-session-'.$role->value,
                'user_id' => $user->id,
                'ip_address' => '192.168.1.10',
                'user_agent' => 'OldBrowser/1.0',
                'payload' => 'old-payload',
                'last_activity' => now()->timestamp,
            ]);

            $this->post('/login', [
                'email' => $user->email,
                'password' => 'password',
            ])->assertRedirect(route($user->dashboardRouteName()));

            $this->assertDatabaseMissing('sessions', ['id' => 'old-session-'.$role->value]);
            $this->assertNotSame('old-remember-token-'.$role->value, $user->fresh()->remember_token);

            Event::assertDispatched(ForceUserLogoutEvent::class, function (ForceUserLogoutEvent $event) use ($user) {
                return $event->userId === (string) $user->id
                    && is_string($event->exceptSessionHash)
                    && $event->exceptSessionHash !== '';
            });

            $this->assertDatabaseHas('activity_logs', [
                'user_id' => $user->id,
                'module' => 'auth',
                'action' => 'single_session_revoked_previous',
            ]);

            $this->post('/logout');
        }
    }

    public function test_disabling_single_session_in_admin_settings_preserves_existing_sessions(): void
    {
        Event::fake([ForceUserLogoutEvent::class]);

        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $staff = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
            'remember_token' => 'keep-remember-token',
        ]);

        // Admin disables single active session in /admin/settings
        $this->actingAs($admin)
            ->post('/admin/settings', [
                'school_name' => 'StockSync Academy',
                'portal_turnstile_enabled' => true,
                'single_session_enabled' => false,
                'portal_max_pin_attempts' => 5,
                'portal_lockout_minutes' => 15,
                'portal_pin_expiry_days' => 90,
                'recycle_bin_retention_days' => 30,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertFalse(SystemSetting::singleSessionEnabled());

        $this->post('/logout');

        DB::table('sessions')->insert([
            'id' => 'existing-staff-session',
            'user_id' => $staff->id,
            'ip_address' => '192.168.1.20',
            'user_agent' => 'DesktopBrowser/1.0',
            'payload' => 'desktop-payload',
            'last_activity' => now()->timestamp,
        ]);

        $this->post('/login', [
            'email' => $staff->email,
            'password' => 'password',
        ])->assertRedirect(route('staff.dashboard'));

        $this->assertDatabaseHas('sessions', ['id' => 'existing-staff-session']);
        $this->assertSame('keep-remember-token', $staff->fresh()->remember_token);
        Event::assertNotDispatched(ForceUserLogoutEvent::class);
    }
}
