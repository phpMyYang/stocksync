<?php

namespace Tests\Feature\StockSync;

use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Department;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class NotificationCenterTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_notifications_endpoints_or_page(): void
    {
        $this->get('/api/notifications')->assertRedirect('/login');
        $this->get('/notifications')->assertRedirect('/login');
    }

    public function test_head_notifications_persist_after_task_completion_and_support_read_toggles(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Notebooks', 'slug' => 'notebooks', 'is_active' => true]);
        $product = Product::create([
            'category_id' => $category->id,
            'sku' => 'LOW-001',
            'name' => 'Low Stock Notebook',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 20,
            'min_stock_level' => 10,
            'is_active' => true,
        ]);

        // Drop stock across threshold to trigger persistent Low Stock notification
        $product->update(['stock_quantity' => 4]);

        $dept = Department::create([
            'name' => 'Registrar Office',
            'code' => 'REG',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);

        $req = Requisition::create([
            'reference_number' => 'REQ-20261222-NOTIF1',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Elena Cruz',
            'status' => RequisitionStatus::PENDING,
        ]);

        // Complete the requisition — original notification MUST persist in Head's history
        $req->update(['status' => RequisitionStatus::READY_FOR_PICKUP]);

        $feed = $this->actingAs($head)->getJson('/api/notifications')->assertOk();
        $this->assertSame(2, $feed->json('unread_count'));
        $this->assertSame(2, $feed->json('total_count'));

        $firstId = $feed->json('items.0.id');

        // Mark single read -> stays in items list, unread_count drops by 1
        $afterSingle = $this->actingAs($head)
            ->postJson("/api/notifications/{$firstId}/read")
            ->assertOk();
        $this->assertSame(1, $afterSingle->json('unread_count'));
        $this->assertSame(2, $afterSingle->json('total_count'));

        // Mark single unread -> restores unread_count
        $afterUnread = $this->actingAs($head)
            ->postJson("/api/notifications/{$firstId}/unread")
            ->assertOk();
        $this->assertSame(2, $afterUnread->json('unread_count'));

        // Mark all read -> unread becomes 0, items still visible in feed
        $afterAll = $this->actingAs($head)
            ->postJson('/api/notifications/read-all')
            ->assertOk();
        $this->assertSame(0, $afterAll->json('unread_count'));
        $this->assertSame(2, $afterAll->json('total_count'));

        // View All Notifications page renders cleanly
        $this->actingAs($head)->get('/notifications')->assertOk();
    }

    public function test_staff_notifications_respect_permission_matrix_and_user_isolation(): void
    {
        $stockStaff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $stockStaff->id,
            'can_access_pos' => false,
            'can_stock_in' => true,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_release_free_supplies' => false,
        ]);

        $reqStaff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $reqStaff->id,
            'can_access_pos' => false,
            'can_stock_in' => false,
            'can_release_dept_requisitions' => true,
            'can_encode_dept_requisitions' => false,
            'can_release_free_supplies' => false,
        ]);

        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Paper', 'slug' => 'paper', 'is_active' => true]);
        $paper = Product::create([
            'category_id' => $category->id,
            'sku' => 'STK-LOW',
            'name' => 'Low Bond Paper',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 120,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);
        $paper->update(['stock_quantity' => 2]);

        $dept = Department::create([
            'name' => 'Guidance',
            'code' => 'GUI',
            'access_pin_hash' => Hash::make('654321'),
            'is_active' => true,
        ]);
        $req = Requisition::create([
            'reference_number' => 'REQ-20261222-READY1',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Mark Reyes',
            'status' => RequisitionStatus::PENDING,
        ]);
        $req->update(['status' => RequisitionStatus::READY_FOR_PICKUP]);

        $stockFeed = $this->actingAs($stockStaff)->getJson('/api/notifications')->assertOk();
        $stockCats = collect($stockFeed->json('items'))->pluck('category')->all();
        $this->assertContains('inventory', $stockCats);
        $this->assertNotContains('requisition', $stockCats);

        $reqFeed = $this->actingAs($reqStaff)->getJson('/api/notifications')->assertOk();
        $reqCats = collect($reqFeed->json('items'))->pluck('category')->all();
        $this->assertContains('requisition', $reqCats);
        $this->assertNotContains('inventory', $reqCats);

        // User isolation: stockStaff cannot mark reqStaff's notification as read
        $otherNotif = WorkspaceNotification::where('user_id', $reqStaff->id)->firstOrFail();
        $this->actingAs($stockStaff)
            ->postJson("/api/notifications/{$otherNotif->id}/read")
            ->assertNotFound();
    }

    public function test_admin_notifications_stay_isolated_to_admin_routes(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        SystemSetting::create([
            'key' => 'maintenance_mode_enabled',
            'value' => '1',
            'group' => 'system',
            'type' => 'boolean',
        ]);

        $response = $this->actingAs($admin)->getJson('/api/notifications')->assertOk();
        $hrefs = collect($response->json('items'))->pluck('href')->all();

        $this->assertNotEmpty($hrefs);
        foreach ($hrefs as $href) {
            $this->assertStringStartsWith('/admin/', $href);
        }
    }
}
