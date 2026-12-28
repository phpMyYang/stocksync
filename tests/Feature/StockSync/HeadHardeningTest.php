<?php

namespace Tests\Feature\StockSync;

use App\Enums\AdjustmentStatus;
use App\Enums\AdjustmentType;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Events\ForceUserLogoutEvent;
use App\Models\Category;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StockAdjustment;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\User;
use App\Notifications\QueuedVerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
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
        Notification::assertSentTo($staff, QueuedVerifyEmail::class);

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
        Notification::assertSentTo($staff, QueuedVerifyEmail::class);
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
        Notification::assertSentTo($staff->fresh(), QueuedVerifyEmail::class);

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
}
