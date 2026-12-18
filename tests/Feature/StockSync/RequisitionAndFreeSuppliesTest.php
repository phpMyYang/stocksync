<?php

namespace Tests\Feature\StockSync;

use App\Actions\FreeSupplies\ReleaseStudentKitAction;
use App\Actions\Requisition\CreateRequisitionAction;
use App\Actions\Requisition\ReleaseRequisitionAction;
use App\Actions\Requisition\ReviewRequisitionAction;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\User;
use App\Services\Requisition\DepartmentPinService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class RequisitionAndFreeSuppliesTest extends TestCase
{
    use RefreshDatabase;

    public function test_department_requisition_lifecycle_and_pin_verification(): void
    {
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $cat = Category::create(['name' => 'Paper', 'slug' => 'paper', 'is_active' => true]);

        $dept = Department::create([
            'name' => 'Registrar Office',
            'code' => 'REG',
            'access_pin_hash' => Hash::make('654321'),
            'pin_expires_at' => now()->addDays(90),
            'is_active' => true,
        ]);

        $officeItem = Product::create([
            'category_id' => $cat->id,
            'sku' => 'BOND-A4',
            'barcode' => 'SSBONDA4',
            'name' => 'A4 Bond Paper',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 180,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        app(DepartmentPinService::class)->verifyOrFail($dept, '654321');

        $req = app(CreateRequisitionAction::class)->execute($dept, [
            'requester_name' => 'Ms. Cruz',
            'purpose' => 'Enrollment',
            'items' => [['product_id' => $officeItem->id, 'quantity' => 4]],
        ]);

        $itemId = $req->items->first()->id;

        $reviewed = app(ReviewRequisitionAction::class)->execute($req->id, [
            'decision' => 'approve',
            'mark_ready' => true,
            'items' => [['id' => $itemId, 'approved_qty' => 3]],
        ], $head);

        $this->assertSame('ready_for_pickup', $reviewed->status->value);

        $released = app(ReleaseRequisitionAction::class)->execute($req->id, [
            'received_by_name' => 'Ms. Cruz',
            'verification_method' => 'pin',
            'access_pin' => '654321',
        ], $staff);

        $this->assertSame('released', $released->status->value);
        $this->assertSame(7, $officeItem->fresh()->stock_quantity);
    }

    public function test_free_supplies_partial_to_full_release_and_double_claim_lock(): void
    {
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $cat = Category::create(['name' => 'Kits', 'slug' => 'kits', 'is_active' => true]);

        $notebook = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-NB',
            'barcode' => 'SSKITNB',
            'name' => 'Kit Notebook',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 15,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $bag = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-BAG',
            'barcode' => 'SSKITBAG',
            'name' => 'Kit Bag',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 150,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $student = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-1001',
            'first_name' => 'Juan',
            'last_name' => 'Dela Cruz',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);

        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Starter Kit',
            'target_grade_level' => 'Grade 11',
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        FreeSupplyCampaignItem::create([
            'campaign_id' => $campaign->id,
            'product_id' => $notebook->id,
            'quantity_per_student' => 2,
        ]);
        FreeSupplyCampaignItem::create([
            'campaign_id' => $campaign->id,
            'product_id' => $bag->id,
            'quantity_per_student' => 1,
        ]);

        $action = app(ReleaseStudentKitAction::class);

        $partial = $action->execute($campaign->id, $student->id, [
            ['product_id' => $notebook->id, 'quantity' => 2],
        ], 'Partial', $staff);
        $this->assertSame('partial', $partial->status->value);

        $full = $action->execute($campaign->id, $student->id, [
            ['product_id' => $bag->id, 'quantity' => 1],
        ], 'Completed', $staff);
        $this->assertSame('claimed', $full->status->value);
        $this->assertSame(8, $notebook->fresh()->stock_quantity);
        $this->assertSame(9, $bag->fresh()->stock_quantity);

        $this->expectException(ValidationException::class);
        $action->execute($campaign->id, $student->id, [
            ['product_id' => $bag->id, 'quantity' => 1],
        ], 'Duplicate attempt', $staff);
    }
}
