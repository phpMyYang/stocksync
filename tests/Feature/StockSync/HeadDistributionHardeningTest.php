<?php

namespace Tests\Feature\StockSync;

use App\Actions\FreeSupplies\ReleaseStudentKitAction;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class HeadDistributionHardeningTest extends TestCase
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
