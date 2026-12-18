<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Models\StaffModulePermission;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RbacAndSecurityTest extends TestCase
{
    use RefreshDatabase;

    public function test_security_headers_are_attached_to_responses(): void
    {
        $response = $this->get('/login');

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    public function test_role_isolation_blocks_cross_role_access(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);

        $this->actingAs($staff)->get('/admin/dashboard')->assertForbidden();
        $this->actingAs($staff)->get('/head/dashboard')->assertForbidden();
        $this->actingAs($head)->get('/admin/dashboard')->assertForbidden();
        $this->actingAs($admin)->get('/head/dashboard')->assertForbidden();
        $this->actingAs($admin)->get('/staff/pos')->assertForbidden();
    }

    public function test_staff_permission_matrix_enforces_module_access(): void
    {
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);

        StaffModulePermission::create([
            'user_id' => $staff->id,
            'can_access_pos' => false,
            'can_stock_in' => true,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_release_free_supplies' => false,
        ]);

        $this->actingAs($staff)->get('/staff/pos')->assertForbidden();
        $this->actingAs($staff)->get('/staff/stock-in')->assertOk();
    }

    public function test_maintenance_mode_blocks_non_admins_but_allows_admin_bypass(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        SystemSetting::create([
            'key' => 'maintenance_mode_enabled',
            'value' => '1',
            'group' => 'system',
            'type' => 'boolean',
        ]);

        $this->actingAs($head)->get('/head/dashboard')->assertStatus(503);
        $this->actingAs($admin)->get('/admin/dashboard')->assertOk();
    }
}
