<?php

namespace Tests\Feature\StockSync;

use App\Actions\FreeSupplies\ReleaseStudentKitAction;
use App\Enums\AdjustmentStatus;
use App\Enums\AdjustmentType;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Events\ForceUserLogoutEvent;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\StockAdjustment;
use App\Models\StockMovement;
use App\Models\Student;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class HeadHardeningTest extends TestCase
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

    public function test_head_staff_lifecycle_requires_verification_dispatches_reverb_logout_and_blocks_non_staff_targets(): void
    {
        Notification::fake();
        Event::fake([ForceUserLogoutEvent::class]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        // 1. Create Staff starts unverified, saves contact number & permissions, sends VerifyEmail
        $this->actingAs($head)
            ->post('/head/staff', [
                'name' => 'Alpha Counter Staff',
                'email' => 'alpha.staff@school.edu.ph',
                'contact_number' => '+63 917 111 2222',
                'password' => 'StrongStaff@2026',
                'password_confirmation' => 'StrongStaff@2026',
                'can_access_pos' => true,
                'can_stock_in' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $staff = User::where('email', 'alpha.staff@school.edu.ph')->firstOrFail();
        $this->assertNull($staff->email_verified_at);
        $this->assertSame('+63 917 111 2222', $staff->contact_number);
        Notification::assertSentTo($staff, VerifyEmail::class);

        // 2. Search & status filter
        $this->actingAs($head)
            ->get('/head/staff?search=Alpha&status=active')
            ->assertOk()
            ->assertSee('Alpha Counter Staff');

        // 3. Edit Staff revokes active DB sessions, marks unverified, dispatches Reverb logout
        $staff->forceFill(['email_verified_at' => now()])->save();
        DB::table('sessions')->insert([
            'id' => 'staff-live-session-1',
            'user_id' => $staff->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'live',
            'last_activity' => now()->timestamp,
        ]);

        Notification::fake();
        $this->actingAs($head)
            ->put("/head/staff/{$staff->id}", [
                'name' => 'Alpha Staff Updated',
                'email' => 'alpha.updated@school.edu.ph',
                'contact_number' => '+63 917 333 4444',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $staff->refresh();
        $this->assertSame('Alpha Staff Updated', $staff->name);
        $this->assertNull($staff->email_verified_at);
        $this->assertSame(0, DB::table('sessions')->where('user_id', $staff->id)->count());
        Notification::assertSentTo($staff, VerifyEmail::class);
        Event::assertDispatched(
            ForceUserLogoutEvent::class,
            fn (ForceUserLogoutEvent $e) => $e->userId === (string) $staff->id
        );

        // 4. Reset password revokes sessions & marks unverified
        $staff->forceFill(['email_verified_at' => now()])->save();
        Notification::fake();
        $this->actingAs($head)
            ->put("/head/staff/{$staff->id}/reset-password", [
                'password' => 'ResetStaff@2026',
                'password_confirmation' => 'ResetStaff@2026',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');
        $this->assertNull($staff->fresh()->email_verified_at);
        Notification::assertSentTo($staff->fresh(), VerifyEmail::class);

        // 5. Deactivate & Archive (Recycle Bin)
        $this->actingAs($head)
            ->patch("/head/staff/{$staff->id}/toggle-status")
            ->assertRedirect();
        $this->assertFalse($staff->fresh()->is_active);

        $this->actingAs($head)
            ->delete("/head/staff/{$staff->id}")
            ->assertRedirect()
            ->assertSessionHas('warning');
        $this->assertSoftDeleted('users', ['id' => $staff->id]);

        // 6. Head cannot edit, reset, deactivate, or delete Admin accounts
        $this->actingAs($head)
            ->put("/head/staff/{$admin->id}", [
                'name' => 'Hijacked Admin',
                'email' => $admin->email,
            ])
            ->assertForbidden();

        $this->actingAs($head)
            ->delete("/head/staff/{$admin->id}")
            ->assertForbidden();
    }

    public function test_head_inventory_filters_product_image_removal_and_adjustments_search(): void
    {
        Storage::fake('public');
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $activeCat = Category::create(['name' => 'Notebooks Active', 'slug' => 'notebooks-active', 'is_active' => true]);
        Category::create(['name' => 'Archived Cat', 'slug' => 'archived-cat', 'is_active' => false]);

        $this->actingAs($head)
            ->get('/head/inventory/categories?search=Notebooks&status=active')
            ->assertOk()
            ->assertSee('Notebooks Active')
            ->assertDontSee('Archived Cat');

        Supplier::create(['name' => 'National Paper Co', 'is_active' => true]);
        Supplier::create(['name' => 'Old Supplier Co', 'is_active' => false]);

        $this->actingAs($head)
            ->get('/head/inventory/suppliers?search=National&status=active')
            ->assertOk()
            ->assertSee('National Paper Co')
            ->assertDontSee('Old Supplier Co');

        // Product image removal deletes file on disk & clears image_path
        Storage::disk('public')->put('products/sample.png', 'fake-image-bytes');
        $product = Product::create([
            'category_id' => $activeCat->id,
            'sku' => 'NB-IMG-01',
            'barcode' => 'SSNBIMG01',
            'name' => 'Spiral Notebook',
            'image_path' => 'products/sample.png',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 20,
            'selling_price' => 30,
            'stock_quantity' => 25,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        $this->actingAs($head)
            ->post("/head/inventory/products/{$product->id}", [
                'category_id' => $activeCat->id,
                'sku' => 'NB-IMG-01',
                'name' => 'Spiral Notebook',
                'product_type' => ProductType::SCHOOL_SUPPLY_SALE->value,
                'unit_of_measure' => 'pcs',
                'cost_price' => 20,
                'selling_price' => 30,
                'min_stock_level' => 5,
                'is_active' => true,
                'remove_image' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertNull($product->fresh()->image_path);
        Storage::disk('public')->assertMissing('products/sample.png');

        // Adjustments search + type filter
        StockAdjustment::create([
            'reference_number' => 'ADJ-TEST-001',
            'product_id' => $product->id,
            'requested_by' => $head->id,
            'adjustment_type' => AdjustmentType::DAMAGED,
            'quantity_delta' => -2,
            'reason' => 'Water spill near shelf',
            'status' => AdjustmentStatus::PENDING,
        ]);

        StockAdjustment::create([
            'reference_number' => 'ADJ-TEST-002',
            'product_id' => $product->id,
            'requested_by' => $head->id,
            'adjustment_type' => AdjustmentType::MISSING,
            'quantity_delta' => -1,
            'reason' => 'Missing unit count',
            'status' => AdjustmentStatus::PENDING,
        ]);

        $this->actingAs($head)
            ->get('/head/inventory/adjustments?search=Water&adjustment_type=damaged')
            ->assertOk()
            ->assertSee('ADJ-TEST-001')
            ->assertDontSee('ADJ-TEST-002');
    }

    public function test_head_pos_oversight_filters_shifts_and_sales_with_receipt_branding(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $cashier = User::factory()->create(['name' => 'Cashier Maria', 'role' => UserRole::STAFF, 'is_active' => true]);

        $shift = PosShift::create([
            'shift_number' => 'SHF-FILTER-01',
            'user_id' => $cashier->id,
            'school_year_id' => $sy->id,
            'opened_at' => now(),
            'opening_cash' => 500,
            'expected_cash' => 600,
            'status' => PosShiftStatus::OPEN,
        ]);

        PosSale::create([
            'receipt_number' => 'POS-REC-001',
            'pos_shift_id' => $shift->id,
            'cashier_id' => $cashier->id,
            'school_year_id' => $sy->id,
            'customer_name' => 'Juan Buyer',
            'subtotal' => 100,
            'total_amount' => 100,
            'amount_tendered' => 100,
            'change_amount' => 0,
            'status' => PosSaleStatus::COMPLETED,
        ]);

        $this->actingAs($head)
            ->get('/head/pos?tab=shifts&search=SHF-FILTER-01&status=open')
            ->assertOk()
            ->assertSee('SHF-FILTER-01');

        $this->actingAs($head)
            ->get('/head/pos?tab=sales&search=POS-REC-001&status=completed')
            ->assertOk()
            ->assertSee('POS-REC-001')
            ->assertSee('StockSync Academy');
    }

    public function test_head_reports_csv_sanitizes_formula_injection_while_preserving_negative_numbers(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $cat = Category::create(['name' => 'General', 'slug' => 'general', 'is_active' => true]);

        $product = Product::create([
            'category_id' => $cat->id,
            'sku' => 'CSV-001',
            'barcode' => 'SSCSV001',
            'name' => '=CMD|calc',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        StockMovement::create([
            'product_id' => $product->id,
            'school_year_id' => $sy->id,
            'performed_by' => $head->id,
            'movement_type' => StockMovementType::ADJUSTMENT_OUT,
            'quantity_change' => -5,
            'balance_before' => 10,
            'balance_after' => 5,
            'reference_number' => '@BADREF',
        ]);

        $csv = $this->actingAs($head)->get(
            '/head/reports/export-csv?type=ledger&date_from='.now()->subDay()->format('Y-m-d').'&date_to='.now()->addDay()->format('Y-m-d')
        );
        $csv->assertOk();
        $content = $csv->streamedContent();

        $this->assertStringContainsString("'=CMD|calc", $content);
        $this->assertStringContainsString("'@BADREF", $content);
        $this->assertStringContainsString(',-5,', $content);
    }

    public function test_head_requisitions_compute_monthly_quota_excluding_soft_deleted(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $cat = Category::create(['name' => 'Office', 'slug' => 'office', 'is_active' => true]);

        $dept = Department::create([
            'name' => 'Finance Dept',
            'code' => 'FIN',
            'monthly_quota' => 1000,
            'access_pin_hash' => Hash::make('123456'),
            'pin_expires_at' => now()->addDays(90),
            'is_active' => true,
        ]);

        $item = Product::create([
            'category_id' => $cat->id,
            'sku' => 'OFF-PAPER',
            'barcode' => 'SSOFFPAPER',
            'name' => 'Bond Paper Ream',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 200,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        $releasedReq = Requisition::create([
            'reference_number' => 'REQ-QUOTA-01',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Mr. Reyes',
            'status' => RequisitionStatus::RELEASED,
            'released_by' => $head->id,
            'released_at' => now(),
        ]);

        RequisitionItem::create([
            'requisition_id' => $releasedReq->id,
            'product_id' => $item->id,
            'requested_qty' => 3,
            'approved_qty' => 3,
            'released_qty' => 3,
        ]);

        // Soft-deleted requisition must NOT count toward monthly quota
        $trashedReq = Requisition::create([
            'reference_number' => 'REQ-QUOTA-TRASH',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Trashed',
            'status' => RequisitionStatus::RELEASED,
            'released_by' => $head->id,
            'released_at' => now(),
        ]);
        RequisitionItem::create([
            'requisition_id' => $trashedReq->id,
            'product_id' => $item->id,
            'requested_qty' => 5,
            'approved_qty' => 5,
            'released_qty' => 5,
        ]);
        $trashedReq->delete();

        $this->actingAs($head)
            ->get('/head/requisitions')
            ->assertOk()
            ->assertSee('REQ-QUOTA-01')
            ->assertSee('"'.$dept->id.'":600', false);
    }

    public function test_head_free_supplies_edit_enforces_schedule_window_and_returns_claims_drilldown(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $cat = Category::create(['name' => 'Student Kits', 'slug' => 'student-kits', 'is_active' => true]);

        $kitItem = Product::create([
            'category_id' => $cat->id,
            'sku' => 'FKIT-01',
            'barcode' => 'SSFKIT01',
            'name' => 'Free Pencil Set',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'set',
            'cost_price' => 25,
            'selling_price' => 0,
            'stock_quantity' => 50,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        $studentClaimed = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-2001',
            'first_name' => 'Ana',
            'last_name' => 'Santos',
            'grade_level' => 'Grade 10',
            'section' => 'RIZAL',
            'is_active' => true,
        ]);

        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-2002',
            'first_name' => 'Ben',
            'last_name' => 'Cruz',
            'grade_level' => 'Grade 10',
            'section' => 'RIZAL',
            'is_active' => true,
        ]);

        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Grade 10 Kit',
            'target_grade_level' => 'Grade 10',
            'target_section' => 'RIZAL',
            'starts_at' => now()->addDays(5)->format('Y-m-d'),
            'ends_at' => now()->addDays(15)->format('Y-m-d'),
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        FreeSupplyCampaignItem::create([
            'campaign_id' => $campaign->id,
            'product_id' => $kitItem->id,
            'quantity_per_student' => 1,
        ]);

        // 1. Future starts_at blocks release
        $action = app(ReleaseStudentKitAction::class);
        try {
            $action->execute($campaign->id, $studentClaimed->id, [
                ['product_id' => $kitItem->id, 'quantity' => 1],
            ], null, $staff);
            $this->fail('Expected future campaign start date to block kit release.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey('campaign_id', $e->errors());
        }

        // 2. Edit campaign retaining same product updates cleanly (no unique constraint collision) and opens date window
        $this->actingAs($head)
            ->put("/head/free-supplies/{$campaign->id}", [
                'name' => 'Grade 10 Kit Revised',
                'target_grade_level' => 'Grade 10',
                'target_section' => 'RIZAL',
                'starts_at' => now()->subDay()->format('Y-m-d'),
                'ends_at' => now()->addDays(5)->format('Y-m-d'),
                'items' => [
                    ['product_id' => $kitItem->id, 'quantity_per_student' => 2],
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertSame('Grade 10 Kit Revised', $campaign->fresh()->name);
        $this->assertSame(2, $campaign->fresh()->items()->first()->quantity_per_student);

        // 3. Release succeeds within active date window, then claims drilldown returns accurate breakdown
        $claim = $action->execute($campaign->id, $studentClaimed->id, [
            ['product_id' => $kitItem->id, 'quantity' => 2],
        ], 'Issued', $staff);

        $this->actingAs($head)
            ->getJson("/head/free-supplies/{$campaign->id}/claims")
            ->assertOk()
            ->assertJsonFragment([
                'student_number' => '2026-2001',
                'status' => 'claimed',
                'claim_number' => $claim->reference_number,
            ])
            ->assertJsonFragment([
                'student_number' => '2026-2002',
                'status' => 'unclaimed',
            ]);

        // 4. Past ends_at blocks subsequent release
        $campaign->update([
            'starts_at' => now()->subDays(10)->format('Y-m-d'),
            'ends_at' => now()->subDay()->format('Y-m-d'),
        ]);
        $studentUnclaimed = Student::where('student_number', '2026-2002')->firstOrFail();

        $this->expectException(ValidationException::class);
        $action->execute($campaign->id, $studentUnclaimed->id, [
            ['product_id' => $kitItem->id, 'quantity' => 2],
        ], null, $staff);
    }

    public function test_head_students_section_filter_and_csv_export_with_formula_protection(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-3001',
            'first_name' => '=EvilName',
            'last_name' => 'Reyes',
            'grade_level' => 'Grade 12',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);

        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-3002',
            'first_name' => 'Carla',
            'last_name' => 'Mendoza',
            'grade_level' => 'Grade 12',
            'section' => 'ABM-B',
            'is_active' => true,
        ]);

        $this->actingAs($head)
            ->get('/head/students?grade_level=Grade+12&section=STEM-A')
            ->assertOk()
            ->assertSee('2026-3001')
            ->assertDontSee('2026-3002');

        $csv = $this->actingAs($head)->get('/head/students/export-csv?grade_level=Grade+12&section=STEM-A');
        $csv->assertOk();
        $content = $csv->streamedContent();

        $this->assertStringContainsString("'=EvilName", $content);
        $this->assertStringContainsString('2026-3001', $content);
        $this->assertStringNotContainsString('2026-3002', $content);
    }
}
