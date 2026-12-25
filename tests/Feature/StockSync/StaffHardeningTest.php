<?php

namespace Tests\Feature\StockSync;

use App\Actions\Pos\ClosePosShiftAction;
use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\ReviewPosVoidRequestAction;
use App\Actions\Pos\VerifyPosShiftAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Events\HeadOperationEvent;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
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
}
