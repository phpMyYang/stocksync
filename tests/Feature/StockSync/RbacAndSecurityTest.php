<?php

namespace Tests\Feature\StockSync;

use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Http\Middleware\EnsureStaffHasPermission;
use App\Models\ActivityLog;
use App\Models\Department;
use App\Models\Requisition;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\Student;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;
use Symfony\Component\HttpKernel\Exception\HttpException;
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

    public function test_staff_global_search_strictly_scopes_requisitions_by_encode_vs_release_permission(): void
    {
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $dept = Department::create([
            'name' => 'Math Department',
            'code' => 'MATH',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);

        $encoderOnly = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $encoderOnly->id,
            'can_encode_dept_requisitions' => true,
            'can_release_dept_requisitions' => false,
        ]);

        $otherEncoder = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $releaserOnly = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $releaserOnly->id,
            'can_encode_dept_requisitions' => false,
            'can_release_dept_requisitions' => true,
        ]);

        Requisition::create([
            'reference_number' => 'REQ-RBAC-OWN',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'RBAC Scope Teacher',
            'status' => RequisitionStatus::PENDING,
            'encoded_by' => $encoderOnly->id,
        ]);

        Requisition::create([
            'reference_number' => 'REQ-RBAC-OTHER',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'RBAC Scope Teacher',
            'status' => RequisitionStatus::PENDING,
            'encoded_by' => $otherEncoder->id,
        ]);

        Requisition::create([
            'reference_number' => 'REQ-RBAC-READY',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'RBAC Scope Teacher',
            'status' => RequisitionStatus::READY_FOR_PICKUP,
            'encoded_by' => $otherEncoder->id,
        ]);

        // Encoder-only sees only their own encoded request
        $encoderRes = $this->actingAs($encoderOnly)
            ->getJson('/api/search?q=REQ-RBAC')
            ->assertOk();

        $encoderTitles = collect($encoderRes->json('groups'))
            ->flatMap(fn ($g) => collect($g['items'])->pluck('title'))
            ->all();

        $this->assertContains('REQ-RBAC-OWN', $encoderTitles);
        $this->assertNotContains('REQ-RBAC-OTHER', $encoderTitles);
        $this->assertNotContains('REQ-RBAC-READY', $encoderTitles);

        // Releaser-only sees releasable request (with ?search= deep link), not pending requests
        $releaserRes = $this->actingAs($releaserOnly)
            ->getJson('/api/search?q=REQ-RBAC')
            ->assertOk();

        $releaserItems = collect($releaserRes->json('groups'))
            ->flatMap(fn ($g) => collect($g['items']));

        $this->assertContains('REQ-RBAC-READY', $releaserItems->pluck('title')->all());
        $this->assertNotContains('REQ-RBAC-OWN', $releaserItems->pluck('title')->all());
        $this->assertNotContains('REQ-RBAC-OTHER', $releaserItems->pluck('title')->all());
        $this->assertContains('/staff/requisitions?search=REQ-RBAC-READY', $releaserItems->pluck('href')->all());
    }

    public function test_staff_free_supplies_blocks_inactive_or_previous_school_year_student_id_lookup(): void
    {
        $oldSy = SchoolYear::create([
            'name' => 'SY 2025-2026',
            'starts_at' => '2025-06-01',
            'ends_at' => '2026-03-31',
            'is_active' => false,
            'is_archived' => true,
        ]);

        $activeSy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $staff->id,
            'can_release_free_supplies' => true,
        ]);

        $inactiveStudent = Student::create([
            'school_year_id' => $activeSy->id,
            'student_number' => '2026-INACTIVE',
            'first_name' => 'Inactive',
            'last_name' => 'Learner',
            'grade_level' => 'Grade 11',
            'section' => 'A',
            'is_active' => false,
        ]);

        $archivedSyStudent = Student::create([
            'school_year_id' => $oldSy->id,
            'student_number' => '2025-ARCHIVED',
            'first_name' => 'Old',
            'last_name' => 'Graduate',
            'grade_level' => 'Grade 12',
            'section' => 'B',
            'is_active' => true,
        ]);

        $activeStudent = Student::create([
            'school_year_id' => $activeSy->id,
            'student_number' => '2026-ACTIVE',
            'first_name' => 'Active',
            'last_name' => 'Student',
            'grade_level' => 'Grade 11',
            'section' => 'A',
            'is_active' => true,
        ]);

        $this->actingAs($staff)
            ->get('/staff/free-supplies?student_id='.$inactiveStudent->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/free-supplies/index')
                ->where('selectedStudent', null)
            );

        $this->actingAs($staff)
            ->get('/staff/free-supplies?student_id='.$archivedSyStudent->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/free-supplies/index')
                ->where('selectedStudent', null)
            );

        $this->actingAs($staff)
            ->get('/staff/free-supplies?student_id='.$activeStudent->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/free-supplies/index')
                ->where('selectedStudent.id', $activeStudent->id)
            );
    }

    public function test_ensure_staff_has_permission_middleware_strictly_rejects_head_and_admin(): void
    {
        $middleware = new EnsureStaffHasPermission;
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        foreach ([$head, $admin] as $nonStaff) {
            $request = Request::create('/staff/pos', 'GET');
            $request->setUserResolver(fn () => $nonStaff);

            try {
                $middleware->handle($request, fn () => response('ok'), 'can_access_pos');
                $this->fail("Expected {$nonStaff->role->value} to be rejected by EnsureStaffHasPermission.");
            } catch (HttpException $e) {
                $this->assertSame(403, $e->getStatusCode());
            }
        }
    }

    public function test_head_activity_logs_excludes_anonymous_auth_events_while_keeping_portal_events(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        ActivityLog::create([
            'user_id' => null,
            'module' => 'auth',
            'action' => 'login_failed',
            'description' => 'Failed sign-in attempt for mystery.admin@stocksync.local.',
        ]);

        ActivityLog::create([
            'user_id' => null,
            'module' => 'requisitions',
            'action' => 'portal_submitted',
            'description' => 'Public portal requisition REQ-PORTAL-999 submitted.',
        ]);

        $this->actingAs($head)
            ->get('/head/activity-logs')
            ->assertOk()
            ->assertSee('REQ-PORTAL-999')
            ->assertDontSee('mystery.admin@stocksync.local');

        $this->actingAs($head)
            ->get('/head/activity-logs?role=portal')
            ->assertOk()
            ->assertSee('REQ-PORTAL-999')
            ->assertDontSee('mystery.admin@stocksync.local');
    }

    public function test_admin_core_account_policy_blocks_mutations_against_staff_targets(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);

        $this->actingAs($admin)
            ->put("/admin/accounts/{$staff->id}", [
                'name' => 'Hijacked Staff',
                'email' => $staff->email,
                'role' => UserRole::HEAD->value,
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->patch("/admin/accounts/{$staff->id}/toggle-status")
            ->assertForbidden();

        $this->actingAs($admin)
            ->put("/admin/accounts/{$staff->id}/reset-password", [
                'password' => 'StrongPass@2026',
                'password_confirmation' => 'StrongPass@2026',
            ])
            ->assertForbidden();

        $this->actingAs($admin)
            ->delete("/admin/accounts/{$staff->id}")
            ->assertForbidden();
    }
}
