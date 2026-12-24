<?php

namespace Tests\Feature\StockSync;

use App\Enums\AdjustmentStatus;
use App\Enums\AdjustmentType;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Events\HeadOperationEvent;
use App\Events\StaffNotificationEvent;
use App\Jobs\ImportStudentsJob;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\StockAdjustment;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\WorkspaceNotification;
use App\Services\Requisition\DepartmentPinService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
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

    public function test_head_receives_deep_linked_notifications_for_lockout_override_void_and_csv_import(): void
    {
        Event::fake([HeadOperationEvent::class]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
        ]);

        // 1. Department PIN Lockout triggers Head notification + Reverb broadcast
        $dept = Department::create([
            'name' => 'Guidance Office',
            'code' => 'GUI',
            'access_pin_hash' => Hash::make('654321'),
            'pin_expires_at' => now()->addDays(90),
            'failed_pin_attempts' => 4,
            'is_active' => true,
        ]);

        try {
            app(DepartmentPinService::class)->verifyOrFail($dept, '000000');
            $this->fail('Expected ValidationException on lockout.');
        } catch (ValidationException) {
            // Expected lockout
        }

        // 2. Direct POS Void via Head Override PIN + Pending Void Request + Closed Shift + Pending Adjustment deep-links
        $shift = PosShift::create([
            'shift_number' => 'SHF-20261224-AAA111',
            'user_id' => $staff->id,
            'school_year_id' => $sy->id,
            'opening_cash' => 500,
            'expected_cash' => 650,
            'status' => PosShiftStatus::OPEN,
            'opened_at' => now(),
        ]);

        $sale = PosSale::create([
            'receipt_number' => 'POS-20261224-VOID01',
            'pos_shift_id' => $shift->id,
            'cashier_id' => $staff->id,
            'school_year_id' => $sy->id,
            'subtotal' => 150,
            'total_amount' => 150,
            'amount_tendered' => 200,
            'change_amount' => 50,
            'status' => PosSaleStatus::VOIDED,
        ]);

        PosVoidRequest::create([
            'pos_sale_id' => $sale->id,
            'requested_by' => $staff->id,
            'approved_by' => $head->id,
            'reason' => 'Wrong item scanned',
            'status' => AdjustmentStatus::APPROVED,
            'approved_at' => now(),
        ]);

        $shift->update([
            'status' => PosShiftStatus::CLOSED,
            'declared_cash' => 650,
            'closed_at' => now(),
        ]);

        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);
        $prod = Product::create([
            'category_id' => $cat->id,
            'sku' => 'PEN-01',
            'name' => 'Ballpen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 10,
            'stock_quantity' => 50,
            'min_stock_level' => 10,
            'is_active' => true,
        ]);

        StockAdjustment::create([
            'reference_number' => 'ADJ-20261224-BBB222',
            'product_id' => $prod->id,
            'school_year_id' => $sy->id,
            'requested_by' => $staff->id,
            'adjustment_type' => AdjustmentType::DAMAGED,
            'quantity_delta' => -2,
            'reason' => 'Damaged box',
            'status' => AdjustmentStatus::PENDING,
        ]);

        // 3. Queued Student CSV Import notifies Head upon completion
        $batchId = 'test_notif_'.now()->format('His');
        $csvPath = "imports/students_{$batchId}.csv";
        Storage::disk('local')->put(
            $csvPath,
            "student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section\n2026-9001,136472189001,Ana,Cruz,Santos,,Grade 11,STEM,St. Luke\n"
        );

        try {
            (new ImportStudentsJob($batchId, $csvPath, $sy->id, $head->id))->handle();
        } finally {
            $statusPath = storage_path("app/imports/reports/status_{$batchId}.json");
            if (File::exists($statusPath)) {
                File::delete($statusPath);
            }
        }

        $notifs = WorkspaceNotification::query()
            ->where('user_id', $head->id)
            ->get();

        $titleKeys = $notifs->pluck('title_key')->all();
        $hrefs = $notifs->pluck('href')->all();

        $this->assertContains('notif.head.dept_locked_title', $titleKeys);
        $this->assertContains('notif.head.void_override_title', $titleKeys);
        $this->assertContains('notif.head.csv_done_title', $titleKeys);

        $this->assertContains('/head/pos?tab=sales&status=voided&search=POS-20261224-VOID01', $hrefs);
        $this->assertContains('/head/pos?tab=shifts&status=closed&search=SHF-20261224-AAA111', $hrefs);
        $this->assertContains('/head/inventory/adjustments?status=pending&search=ADJ-20261224-BBB222', $hrefs);

        Event::assertDispatched(HeadOperationEvent::class, fn ($e) => $e->type === 'department.pin_locked');
        Event::assertDispatched(HeadOperationEvent::class, fn ($e) => $e->type === 'students.import_completed');
    }

    public function test_staff_receives_deep_linked_notifications_and_reverb_broadcasts_for_all_reviews(): void
    {
        Event::fake([StaffNotificationEvent::class]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
        ]);

        $encoderStaff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $encoderStaff->id,
            'can_access_pos' => true,
            'can_stock_in' => true,
            'can_encode_dept_requisitions' => true,
            'can_release_dept_requisitions' => false,
            'can_release_free_supplies' => true,
        ]);

        // 1. Walk-in approved (encoder without release perm) & Walk-in rejected both notify encoder with deep links
        $dept = Department::create([
            'name' => 'Science Dept',
            'code' => 'SCI',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);

        $walkInApproved = Requisition::create([
            'reference_number' => 'REQ-WALKIN-OK1',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Sir Leo',
            'status' => RequisitionStatus::PENDING,
            'encoded_by' => $encoderStaff->id,
        ]);
        $walkInApproved->update(['status' => RequisitionStatus::READY_FOR_PICKUP]);

        $walkInRejected = Requisition::create([
            'reference_number' => 'REQ-WALKIN-NO2',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Maam Bea',
            'status' => RequisitionStatus::PENDING,
            'encoded_by' => $encoderStaff->id,
        ]);
        $walkInRejected->update([
            'status' => RequisitionStatus::REJECTED,
            'review_remarks' => 'Over monthly quota',
        ]);

        // 2. POS Void Approved & Shift Verified deep-link directly to Staff Shift Log filters
        $shift = PosShift::create([
            'shift_number' => 'SHF-STAFF-777',
            'user_id' => $encoderStaff->id,
            'school_year_id' => $sy->id,
            'opening_cash' => 500,
            'expected_cash' => 500,
            'declared_cash' => 500,
            'status' => PosShiftStatus::CLOSED,
            'opened_at' => now(),
            'closed_at' => now(),
        ]);
        $sale = PosSale::create([
            'receipt_number' => 'POS-STAFF-888',
            'pos_shift_id' => $shift->id,
            'cashier_id' => $encoderStaff->id,
            'school_year_id' => $sy->id,
            'subtotal' => 90,
            'total_amount' => 90,
            'amount_tendered' => 100,
            'change_amount' => 10,
            'status' => PosSaleStatus::COMPLETED,
        ]);
        $voidReq = PosVoidRequest::create([
            'pos_sale_id' => $sale->id,
            'requested_by' => $encoderStaff->id,
            'reason' => 'Duplicate punch',
            'status' => AdjustmentStatus::PENDING,
        ]);
        $voidReq->update(['status' => AdjustmentStatus::APPROVED, 'approved_by' => $head->id]);
        $shift->update(['status' => PosShiftStatus::VERIFIED, 'verified_by' => $head->id]);

        // 3. Stock Adjustment reviewed deep-links to SKU & Free Kit Campaign re-activation notifies staff
        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);
        $prod = Product::create([
            'category_id' => $cat->id,
            'sku' => 'SKU-STF-01',
            'name' => 'Chalk',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'box',
            'cost_price' => 30,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);
        $adj = StockAdjustment::create([
            'reference_number' => 'ADJ-STF-999',
            'product_id' => $prod->id,
            'school_year_id' => $sy->id,
            'requested_by' => $encoderStaff->id,
            'adjustment_type' => AdjustmentType::DAMAGED,
            'quantity_delta' => -2,
            'reason' => 'Wet box',
            'status' => AdjustmentStatus::PENDING,
        ]);
        $adj->update(['status' => AdjustmentStatus::APPROVED, 'reviewed_by' => $head->id]);

        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Draft Kit Campaign',
            'target_grade_level' => 'Grade 11',
            'is_active' => false,
            'created_by' => $head->id,
        ]);
        $campaign->update(['is_active' => true]);

        $notifs = WorkspaceNotification::where('user_id', $encoderStaff->id)->get();
        $titleKeys = $notifs->pluck('title_key')->all();
        $hrefs = $notifs->pluck('href')->all();

        $this->assertContains('notif.staff.walkin_approved_title', $titleKeys);
        $this->assertContains('notif.staff.walkin_rejected_title', $titleKeys);
        $this->assertContains('notif.staff.void_approved_title', $titleKeys);
        $this->assertContains('notif.staff.shift_verified_title', $titleKeys);
        $this->assertContains('notif.staff.adj_approved_title', $titleKeys);
        $this->assertContains('notif.staff.campaign_reopened_title', $titleKeys);

        $this->assertContains('/staff/requisitions?search=REQ-WALKIN-OK1', $hrefs);
        $this->assertContains('/staff/requisitions?search=REQ-WALKIN-NO2', $hrefs);
        $this->assertContains('/staff/shifts?sale_status=voided&sale_search=POS-STAFF-888', $hrefs);
        $this->assertContains('/staff/shifts?shift_status=verified&shift_search=SHF-STAFF-777', $hrefs);
        $this->assertContains('/staff/stock-in?search=SKU-STF-01', $hrefs);

        Event::assertDispatched(StaffNotificationEvent::class, fn ($e) => $e->type === 'requisition.walkin_approved');
        Event::assertDispatched(StaffNotificationEvent::class, fn ($e) => $e->type === 'requisition.walkin_rejected');
        Event::assertDispatched(StaffNotificationEvent::class, fn ($e) => $e->type === 'pos.void_approved');
        Event::assertDispatched(StaffNotificationEvent::class, fn ($e) => $e->type === 'pos.shift_verified');
        Event::assertDispatched(StaffNotificationEvent::class, fn ($e) => $e->type === 'inventory.adjustment_approved');
        Event::assertDispatched(StaffNotificationEvent::class, fn ($e) => $e->type === 'free_supplies.campaign_reopened');
    }
}
