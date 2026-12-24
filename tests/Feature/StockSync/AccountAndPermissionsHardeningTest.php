<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Events\StaffNotificationEvent;
use App\Models\ActivityLog;
use App\Models\StaffModulePermission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountAndPermissionsHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_core_account_normalizes_email_and_clears_override_pin_for_admin_role(): void
    {
        Notification::fake();

        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        // 1. Creating an Admin with mixed-case email & stray override_pin normalizes email and drops PIN
        $this->actingAs($admin)
            ->post('/admin/accounts', [
                'name' => '  Second Admin  ',
                'email' => '  Second.Admin@School.EDU.PH  ',
                'contact_number' => '  +63 917 555 0001  ',
                'role' => UserRole::ADMIN->value,
                'password' => 'AdminPass@2026',
                'password_confirmation' => 'AdminPass@2026',
                'override_pin' => '123456',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $secondAdmin = User::where('email', 'second.admin@school.edu.ph')->firstOrFail();
        $this->assertSame('Second Admin', $secondAdmin->name);
        $this->assertSame('+63 917 555 0001', $secondAdmin->contact_number);
        $this->assertNull($secondAdmin->override_pin);

        // 2. Converting an existing Head (with override_pin) into Admin clears override_pin
        $head = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
            'override_pin' => Hash::make('654321'),
        ]);

        $this->actingAs($admin)
            ->put("/admin/accounts/{$head->id}", [
                'name' => 'Promoted Admin',
                'email' => '  PROMOTED.ADMIN@School.Edu.Ph ',
                'contact_number' => '',
                'role' => UserRole::ADMIN->value,
                'override_pin' => '999999',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $head->refresh();
        $this->assertSame(UserRole::ADMIN, $head->role);
        $this->assertSame('promoted.admin@school.edu.ph', $head->email);
        $this->assertNull($head->override_pin);
    }

    public function test_staff_creation_normalizes_email_and_logs_verification_email_sent(): void
    {
        Notification::fake();

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $this->actingAs($head)
            ->post('/head/staff', [
                'name' => '  Maria Counter  ',
                'email' => '  Maria.Counter@School.EDU.PH  ',
                'contact_number' => '  +63 917 222 3333  ',
                'password' => 'StaffPass@2026',
                'password_confirmation' => 'StaffPass@2026',
                'can_access_pos' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $staff = User::where('email', 'maria.counter@school.edu.ph')->firstOrFail();
        $this->assertSame('Maria Counter', $staff->name);

        $log = ActivityLog::query()
            ->where('module', 'staff_management')
            ->where('action', 'created_staff')
            ->where('auditable_id', $staff->id)
            ->latest()
            ->firstOrFail();

        $this->assertTrue((bool) ($log->properties['verification_email_sent'] ?? false));
    }

    public function test_updating_permissions_restores_soft_deleted_row_and_broadcasts_permissions_meta(): void
    {
        Event::fake([StaffNotificationEvent::class]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);

        $perm = StaffModulePermission::create([
            'user_id' => $staff->id,
            'can_access_pos' => true,
            'can_release_free_supplies' => false,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_stock_in' => false,
            'updated_by' => $head->id,
        ]);
        $perm->delete();
        $this->assertSoftDeleted('staff_module_permissions', ['id' => $perm->id]);

        $this->actingAs($head)
            ->put("/head/staff/{$staff->id}/permissions", [
                'can_access_pos' => false,
                'can_release_free_supplies' => true,
                'can_release_dept_requisitions' => false,
                'can_encode_dept_requisitions' => false,
                'can_stock_in' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $restored = StaffModulePermission::where('user_id', $staff->id)->firstOrFail();
        $this->assertFalse($restored->can_access_pos);
        $this->assertTrue($restored->can_release_free_supplies);
        $this->assertTrue($restored->can_stock_in);

        Event::assertDispatched(StaffNotificationEvent::class, function (StaffNotificationEvent $event) use ($staff) {
            return $event->userId === (string) $staff->id
                && $event->type === 'permissions.updated'
                && ($event->meta['permissions']['can_access_pos'] ?? true) === false
                && ($event->meta['permissions']['can_stock_in'] ?? false) === true;
        });
    }
}
