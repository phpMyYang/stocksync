<?php

namespace Tests\Feature\StockSync;

use App\Actions\FreeSupplies\ReleaseStudentKitAction;
use App\Actions\Pos\ClosePosShiftAction;
use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\ReviewPosVoidRequestAction;
use App\Actions\Pos\VerifyPosShiftAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Actions\Requisition\CreateRequisitionAction;
use App\Actions\Requisition\ReviewRequisitionAction;
use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Events\HeadOperationEvent;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\StockAdjustment;
use App\Models\Student;
use App\Models\StudentClaim;
use App\Models\User;
use App\Services\Inventory\StockLedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StaffHardeningTest extends TestCase
{
    use RefreshDatabase;

    private function seedActiveSy(): SchoolYear
    {
        return SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);
    }

    private function createStaffWithPermissions(array $overrides = []): User
    {
        $staff = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        StaffModulePermission::create(array_merge([
            'user_id' => $staff->id,
            'can_access_pos' => false,
            'can_release_free_supplies' => false,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_stock_in' => false,
        ], $overrides));

        return $staff;
    }

    public function test_staff_dashboard_caps_recent_activity_at_50_and_scopes_kpis_by_permission(): void
    {
        $this->seedActiveSy();
        $staff = $this->createStaffWithPermissions(['can_stock_in' => true]);

        for ($i = 1; $i <= 55; $i++) {
            ActivityLog::create([
                'user_id' => $staff->id,
                'module' => 'inventory',
                'action' => 'stock_in',
                'description' => "Test counter activity #{$i}",
            ]);
        }

        // Open shift + sale exist in DB, but can_access_pos is false
        $shift = app(OpenPosShiftAction::class)->execute(200.00, $staff);
        PosSale::create([
            'receipt_number' => 'POS-TEST-001',
            'pos_shift_id' => $shift->id,
            'cashier_id' => $staff->id,
            'school_year_id' => $shift->school_year_id,
            'subtotal' => 150.00,
            'total_amount' => 150.00,
            'amount_tendered' => 200.00,
            'change_amount' => 50.00,
            'status' => PosSaleStatus::COMPLETED,
        ]);

        $this->actingAs($staff)
            ->get('/staff/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/dashboard')
                ->has('summary.recent_activity', 50)
                ->where('summary.active_shift', null)
                ->where('summary.kpis.today_sales', 0)
                ->where('summary.kpis.today_tx_count', 0)
            );
    }

    public function test_pos_verified_shift_void_lock_pending_void_close_guard_and_head_alert(): void
    {
        Event::fake([HeadOperationEvent::class]);
        $this->seedActiveSy();

        $head = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
            'override_pin' => Hash::make('654321'),
        ]);
        $staff = $this->createStaffWithPermissions(['can_access_pos' => true]);
        $cat = Category::create(['name' => 'Notebooks', 'slug' => 'notebooks', 'is_active' => true]);
        $product = Product::create([
            'category_id' => $cat->id,
            'sku' => 'NB-100',
            'barcode' => 'SSNB100',
            'name' => 'Spiral Notebook',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 20,
            'selling_price' => 35,
            'stock_quantity' => 20,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        $shift = app(OpenPosShiftAction::class)->execute(500.00, $staff);
        $sale = app(ProcessPosSaleAction::class)->execute([
            'customer_name' => 'Student One',
            'amount_tendered' => 100.00,
            'items' => [['product_id' => $product->id, 'quantity' => 2]],
        ], $staff);

        // 1. Staff submits void request -> Head receives live HeadOperationEvent
        $this->actingAs($staff)
            ->post("/staff/pos/sales/{$sale->id}/void", [
                'mode' => 'request',
                'reason' => 'Wrong quantity punched',
            ])
            ->assertRedirect()
            ->assertSessionHas('info');

        $voidReq = PosVoidRequest::where('pos_sale_id', $sale->id)->firstOrFail();
        $this->assertSame(AdjustmentStatus::PENDING, $voidReq->status);

        Event::assertDispatched(
            HeadOperationEvent::class,
            fn (HeadOperationEvent $e) => $e->type === 'pos.void_requested'
                && ($e->meta['receipt_number'] ?? null) === $sale->receipt_number
        );

        // 2. Closing shift is blocked while void request is pending
        $this->actingAs($staff)
            ->post('/staff/pos/shifts/close', [
                'declared_cash' => 570.00,
                'notes' => 'End of day',
            ])
            ->assertSessionHasErrors('shift');

        $this->assertSame(PosShiftStatus::OPEN, $shift->fresh()->status);

        // 3. Reject void request -> shift closes cleanly -> Head verifies shift
        app(ReviewPosVoidRequestAction::class)->execute($voidReq->id, 'reject', $head);
        $closed = app(ClosePosShiftAction::class)->execute(570.00, 'Exact count', $staff);
        $verified = app(VerifyPosShiftAction::class)->execute($closed->id, 'Verified OK', $head);
        $this->assertSame(PosShiftStatus::VERIFIED, $verified->status);

        // 4. Attempting to void a receipt from a VERIFIED shift is blocked on both HTTP and Action layers
        $this->actingAs($staff)
            ->post("/staff/pos/sales/{$sale->id}/void", [
                'mode' => 'pin',
                'head_id' => $head->id,
                'override_pin' => '654321',
                'reason' => 'Late void attempt',
            ])
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertSame(PosSaleStatus::COMPLETED, $sale->fresh()->status);
        $this->assertEquals(570.00, (float) $verified->fresh()->expected_cash);
        $this->assertEquals(0.00, (float) $verified->fresh()->variance);

        $this->expectException(ValidationException::class);
        app(VoidPosSaleAction::class)->performVoid($sale->id, 'Direct action attempt', $staff, $head);
    }

    public function test_pos_category_filter_full_scan_catalog_shift_stats_and_escaped_like(): void
    {
        $this->seedActiveSy();
        $staff = $this->createStaffWithPermissions(['can_access_pos' => true]);

        $catPens = Category::create(['name' => 'Pens', 'slug' => 'pens', 'is_active' => true]);
        $catPaper = Category::create(['name' => 'Paper', 'slug' => 'paper', 'is_active' => true]);

        $pen = Product::create([
            'category_id' => $catPens->id,
            'sku' => 'PEN-50',
            'barcode' => 'SSPEN50',
            'name' => '50% Ink Promo Pen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 10,
            'stock_quantity' => 15,
            'min_stock_level' => 3,
            'is_active' => true,
        ]);

        Product::create([
            'category_id' => $catPaper->id,
            'sku' => 'PAD-01',
            'barcode' => 'SSPAD01',
            'name' => 'Intermediate Pad',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pad',
            'cost_price' => 15,
            'selling_price' => 25,
            'stock_quantity' => 15,
            'min_stock_level' => 3,
            'is_active' => true,
        ]);

        app(OpenPosShiftAction::class)->execute(100.00, $staff);
        app(ProcessPosSaleAction::class)->execute([
            'customer_name' => 'Buyer 1',
            'amount_tendered' => 20.00,
            'items' => [['product_id' => $pen->id, 'quantity' => 1]],
        ], $staff);

        // Bare "%" must be escaped (cannot act as a match-all SQL wildcard)
        $this->actingAs($staff)
            ->get('/staff/pos?search='.urlencode('%'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/pos/index')
                ->has('products', 0)
                ->has('scanCatalog', 2)
            );

        // Keyword + category filter narrows products to 1, while scanCatalog retains both active POS products
        $this->actingAs($staff)
            ->get('/staff/pos?search=Promo&category_id='.$catPens->id)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/pos/index')
                ->has('products', 1)
                ->where('products.0.sku', 'PEN-50')
                ->has('scanCatalog', 2)
                ->has('categories', 2)
                ->where('shiftStats.completed_count', 1)
                ->where('shiftStats.voided_count', 0)
                ->where('shiftStats.pending_voids_count', 0)
            );
    }

    public function test_shift_log_filters_shifts_and_sales_with_escaped_like(): void
    {
        $sy = $this->seedActiveSy();
        $staff = $this->createStaffWithPermissions(['can_access_pos' => true]);

        $shiftOpen = PosShift::create([
            'shift_number' => 'SHF-OPEN-100',
            'user_id' => $staff->id,
            'school_year_id' => $sy->id,
            'opened_at' => now()->subHours(2),
            'opening_cash' => 200,
            'expected_cash' => 200,
            'status' => PosShiftStatus::OPEN,
            'notes' => '100% Morning float',
        ]);

        $shiftClosed = PosShift::create([
            'shift_number' => 'SHF-CLOSED-200',
            'user_id' => $staff->id,
            'school_year_id' => $sy->id,
            'opened_at' => now()->subDay(),
            'closed_at' => now()->subHours(18),
            'opening_cash' => 300,
            'expected_cash' => 350,
            'declared_cash' => 350,
            'variance' => 0,
            'status' => PosShiftStatus::CLOSED,
            'notes' => 'Afternoon counter',
        ]);

        PosSale::create([
            'receipt_number' => 'POS-DONE-01',
            'pos_shift_id' => $shiftOpen->id,
            'cashier_id' => $staff->id,
            'school_year_id' => $sy->id,
            'customer_name' => 'Ana Santos',
            'subtotal' => 50,
            'total_amount' => 50,
            'amount_tendered' => 50,
            'change_amount' => 0,
            'status' => PosSaleStatus::COMPLETED,
        ]);

        PosSale::create([
            'receipt_number' => 'POS-VOID-02',
            'pos_shift_id' => $shiftClosed->id,
            'cashier_id' => $staff->id,
            'school_year_id' => $sy->id,
            'customer_name' => 'Ben Cruz',
            'subtotal' => 75,
            'total_amount' => 75,
            'amount_tendered' => 100,
            'change_amount' => 25,
            'status' => PosSaleStatus::VOIDED,
        ]);

        // Bare "%" must be escaped (cannot act as a match-all SQL wildcard)
        $this->actingAs($staff)
            ->get('/staff/shifts?shift_search='.urlencode('%').'&sale_search='.urlencode('%'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/shifts/index')
                ->has('shifts.data', 0)
                ->has('sales.data', 0)
            );

        $this->actingAs($staff)
            ->get('/staff/shifts?shift_status=open&shift_search=Morning&sale_status=voided&sale_search=Ben')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/shifts/index')
                ->has('shifts.data', 1)
                ->where('shifts.data.0.shift_number', 'SHF-OPEN-100')
                ->has('sales.data', 1)
                ->where('sales.data.0.receipt_number', 'POS-VOID-02')
            );
    }

    public function test_stock_in_isolates_stock_in_history_supports_unit_cost_positive_audit_variance_and_head_alert(): void
    {
        Event::fake([HeadOperationEvent::class]);
        $this->seedActiveSy();
        $staff = $this->createStaffWithPermissions(['can_stock_in' => true]);

        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);
        $lowProd = Product::create([
            'category_id' => $cat->id,
            'sku' => 'LOW-01',
            'barcode' => 'SSLOW01',
            'name' => 'Chalk Box',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'box',
            'cost_price' => 45,
            'selling_price' => 0,
            'stock_quantity' => 2,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);
        $healthyProd = Product::create([
            'category_id' => $cat->id,
            'sku' => 'OK-01',
            'barcode' => 'SSOK01',
            'name' => 'Whiteboard Marker',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 18,
            'selling_price' => 30,
            'stock_quantity' => 25,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        // 1. Staff encodes a Stock-In delivery with unit_cost
        $this->actingAs($staff)
            ->post('/staff/stock-in/receive', [
                'product_id' => $healthyProd->id,
                'quantity' => 10,
                'unit_cost' => 19.50,
                'reference_number' => 'DR-8881',
                'remarks' => 'Supplier delivery',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        // 2. Also record a POS_SALE (-3) under the SAME staff actor
        app(StockLedgerService::class)->record(
            productId: $healthyProd->id,
            type: StockMovementType::POS_SALE,
            quantityChange: -3,
            actor: $staff,
            referenceNumber: 'POS-999'
        );

        // 3. Submit positive audit_variance (+4) -> persists +4 and notifies Head in real time
        $this->actingAs($staff)
            ->post('/staff/stock-in/adjustments', [
                'product_id' => $lowProd->id,
                'adjustment_type' => 'audit_variance',
                'direction' => 'in',
                'quantity' => 4,
                'reason' => 'Found extra unopened boxes during physical audit',
            ])
            ->assertRedirect()
            ->assertSessionHas('info');

        $adj = StockAdjustment::where('product_id', $lowProd->id)->firstOrFail();
        $this->assertSame(4, $adj->quantity_delta);

        Event::assertDispatched(
            HeadOperationEvent::class,
            fn (HeadOperationEvent $e) => $e->type === 'inventory.adjustment_requested'
                && ($e->meta['adjustment_id'] ?? null) === $adj->id
        );

        // 4. Stock-In history MUST isolate STOCK_IN only (no -3 POS_SALE) and low_stock_only filters accurately
        $this->actingAs($staff)
            ->get('/staff/stock-in?low_stock_only=1')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/stock-in/index')
                ->has('products.data', 1)
                ->where('products.data.0.sku', 'LOW-01')
                ->has('myMovements.data', 1)
                ->where('myMovements.data.0.movement_type', 'stock_in')
                ->where('myMovements.data.0.quantity_change', 10)
                ->where('myMovements.data.0.unit_cost', '19.50')
                ->has('myAdjustments.data', 1)
                ->where('myAdjustments.data.0.quantity_delta', 4)
            );
    }

    public function test_requisitions_enforce_encode_vs_release_permissions_and_track_walk_ins(): void
    {
        $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $encoderOnly = $this->createStaffWithPermissions([
            'can_encode_dept_requisitions' => true,
            'can_release_dept_requisitions' => false,
        ]);
        $releaser = $this->createStaffWithPermissions([
            'can_encode_dept_requisitions' => false,
            'can_release_dept_requisitions' => true,
        ]);

        $deptA = Department::create([
            'name' => 'Science Dept',
            'code' => 'SCI',
            'access_pin_hash' => Hash::make('111222'),
            'pin_expires_at' => now()->addDays(60),
            'is_active' => true,
        ]);
        $deptB = Department::create([
            'name' => 'Math Dept',
            'code' => 'MTH',
            'access_pin_hash' => Hash::make('333444'),
            'pin_expires_at' => now()->addDays(60),
            'is_active' => true,
        ]);

        $cat = Category::create(['name' => 'Office', 'slug' => 'office', 'is_active' => true]);
        $paper = Product::create([
            'category_id' => $cat->id,
            'sku' => 'OFF-A4',
            'barcode' => 'SSOFFA4',
            'name' => 'Bond Paper A4',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 180,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        // 1. Encoder-only staff submits walk-in -> appears in myEncoded; cannot access release endpoint (403)
        $this->actingAs($encoderOnly)
            ->post('/staff/requisitions/walk-in', [
                'department_id' => $deptA->id,
                'requester_name' => 'Sir Reyes',
                'purpose' => 'Lab worksheets',
                'items' => [['product_id' => $paper->id, 'quantity' => 2]],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->actingAs($encoderOnly)
            ->get('/staff/requisitions')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/requisitions/index')
                ->where('canEncode', true)
                ->where('canRelease', false)
                ->where('releasable', null)
                ->has('myEncoded.data', 1)
                ->where('myEncoded.data.0.requester_name', 'Sir Reyes')
            );

        $reqA = app(CreateRequisitionAction::class)->execute($deptA, [
            'requester_name' => 'Ms. Science',
            'purpose' => 'Exam print',
            'items' => [['product_id' => $paper->id, 'quantity' => 2]],
        ]);
        $reqB = app(CreateRequisitionAction::class)->execute($deptB, [
            'requester_name' => 'Mr. Math',
            'purpose' => 'Quiz print',
            'items' => [['product_id' => $paper->id, 'quantity' => 1]],
        ]);

        app(ReviewRequisitionAction::class)->execute($reqA->id, [
            'decision' => 'approve',
            'mark_ready' => true,
            'items' => [['id' => $reqA->items->first()->id, 'approved_qty' => 2]],
        ], $head);
        app(ReviewRequisitionAction::class)->execute($reqB->id, [
            'decision' => 'approve',
            'mark_ready' => true,
            'items' => [['id' => $reqB->items->first()->id, 'approved_qty' => 1]],
        ], $head);

        $this->actingAs($encoderOnly)
            ->post("/staff/requisitions/{$reqA->id}/release", [
                'received_by_name' => 'Ms. Science',
                'verification_method' => 'pin',
                'access_pin' => '111222',
            ])
            ->assertForbidden();

        // 2. Releaser filters by department_id & search cleanly
        $this->actingAs($releaser)
            ->get('/staff/requisitions?department_id='.$deptB->id.'&search=Math')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/requisitions/index')
                ->has('releasable.data', 1)
                ->where('releasable.data.0.id', $reqB->id)
            );
    }

    public function test_free_supplies_schedule_notices_no_match_claim_filters_and_permission_guard(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = $this->createStaffWithPermissions(['can_release_free_supplies' => true]);
        $noPermStaff = $this->createStaffWithPermissions(['can_release_free_supplies' => false]);

        $this->actingAs($noPermStaff)->get('/staff/free-supplies')->assertForbidden();

        $cat = Category::create(['name' => 'Kits', 'slug' => 'kits', 'is_active' => true]);
        $notebook = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-NB1',
            'barcode' => 'SSKITNB1',
            'name' => 'Starter Notebook',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 15,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);
        $pen = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-PN1',
            'barcode' => 'SSKITPN1',
            'name' => 'Starter Pen',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 8,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $student = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-9901',
            'lrn' => '109876543210',
            'first_name' => 'Maria',
            'last_name' => 'Clara',
            'suffix' => 'Jr.',
            'grade_level' => 'Grade 10',
            'strand' => 'STEM',
            'section' => 'Rizal',
            'is_active' => true,
        ]);

        $openCampaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Open Grade 10 Kit',
            'target_grade_level' => 'Grade 10',
            'starts_at' => now()->subDay()->toDateString(),
            'ends_at' => now()->addDays(5)->toDateString(),
            'is_active' => true,
            'created_by' => $head->id,
        ]);
        FreeSupplyCampaignItem::create([
            'campaign_id' => $openCampaign->id,
            'product_id' => $notebook->id,
            'quantity_per_student' => 1,
        ]);
        FreeSupplyCampaignItem::create([
            'campaign_id' => $openCampaign->id,
            'product_id' => $pen->id,
            'quantity_per_student' => 1,
        ]);

        FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Upcoming Grade 10 Bonus',
            'target_grade_level' => 'Grade 10',
            'starts_at' => now()->addDays(3)->toDateString(),
            'ends_at' => now()->addDays(10)->toDateString(),
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Ended Grade 10 Promo',
            'target_grade_level' => 'Grade 10',
            'starts_at' => now()->subDays(10)->toDateString(),
            'ends_at' => now()->subDay()->toDateString(),
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        // 1. Unknown student search returns empty matchedStudents and null selectedStudent
        $this->actingAs($staff)
            ->get('/staff/free-supplies?search=NO-SUCH-LRN')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/free-supplies/index')
                ->where('selectedStudent', null)
                ->has('matchedStudents', 0)
            );

        // 2. Partial release + schedule notices (1 open campaign + 2 scheduled notices: upcoming & ended)
        app(ReleaseStudentKitAction::class)->execute($openCampaign->id, $student->id, [
            ['product_id' => $notebook->id, 'quantity' => 1],
        ], 'Partial release', $staff);

        // 2a. Scan by Student Number
        $this->actingAs($staff)
            ->get('/staff/free-supplies?search=2026-9901&claim_status=partial&claim_search=Maria')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/free-supplies/index')
                ->where('selectedStudent.student_number', '2026-9901')
                ->where('selectedStudent.lrn', '109876543210')
                ->where('selectedStudent.strand', 'STEM')
                ->where('selectedStudent.suffix', 'Jr.')
                ->has('eligibleCampaigns', 1)
                ->where('eligibleCampaigns.0.name', 'Open Grade 10 Kit')
                ->has('scheduledCampaignNotices', 2)
                ->has('myClaims.data', 1)
                ->where('myClaims.data.0.status', 'partial')
            );

        // 2b. Scan by LRN + filter claims by LRN
        $this->actingAs($staff)
            ->get('/staff/free-supplies?search=109876543210&claim_search=109876543210')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff/free-supplies/index')
                ->where('selectedStudent.student_number', '2026-9901')
                ->where('selectedStudent.lrn', '109876543210')
                ->has('myClaims.data', 1)
            );

        // 2c. HTTP release requires signature_data and saves PNG signature + receiver name on student_claims
        Storage::fake('local');
        Storage::fake('public');
        $this->actingAs($staff)
            ->post('/staff/free-supplies/release', [
                'campaign_id' => $openCampaign->id,
                'student_id' => $student->id,
                'received_by_name' => 'Maria Clara Jr.',
                'items' => [['product_id' => $pen->id, 'quantity' => 1]],
            ])
            ->assertSessionHasErrors('signature_data');

        $fakePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        $this->actingAs($staff)
            ->post('/staff/free-supplies/release', [
                'campaign_id' => $openCampaign->id,
                'student_id' => $student->id,
                'received_by_name' => 'Parent of Maria',
                'signature_data' => $fakePng,
                'remarks' => 'Completed with parent signature',
                'items' => [['product_id' => $pen->id, 'quantity' => 1]],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $savedClaim = StudentClaim::where('student_id', $student->id)
            ->where('campaign_id', $openCampaign->id)
            ->firstOrFail();
        $this->assertSame('Parent of Maria', $savedClaim->received_by_name);
        $this->assertNotNull($savedClaim->signature_path);
        Storage::disk('local')->assertExists($savedClaim->signature_path);
        Storage::disk('public')->assertMissing($savedClaim->signature_path);

        // 3. Claim is now fully claimed (partial filter returns 0, claimed filter returns 1 with signature_path)
        $this->actingAs($staff)
            ->get('/staff/free-supplies?claim_status=claimed')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('myClaims.data', 1)
                ->where('myClaims.data.0.received_by_name', 'Parent of Maria')
                ->where('myClaims.data.0.signature_path', $savedClaim->signature_path)
            );
    }
}
