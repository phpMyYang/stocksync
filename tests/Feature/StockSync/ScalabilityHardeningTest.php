<?php

namespace Tests\Feature\StockSync;

use App\Enums\ClaimStatus;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\StockMovement;
use App\Models\Student;
use App\Models\StudentClaim;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\WorkspaceNotification;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Support\PhDate;
use App\Support\SqlLike;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ScalabilityHardeningTest extends TestCase
{
    use RefreshDatabase;

    private function seedActiveSy(string $name = 'SY 2026-2027'): SchoolYear
    {
        return SchoolYear::create([
            'name' => $name,
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);
    }

    public function test_free_supply_campaign_summary_uses_single_aggregate_query_and_excludes_inactive_or_trashed(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Grade 11 Starter Kits',
            'target_grade_level' => 'Grade 11',
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        $sClaimed = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-1001',
            'first_name' => 'Ana',
            'last_name' => 'Cruz',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);

        $sPartial = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-1002',
            'first_name' => 'Ben',
            'last_name' => 'Diaz',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);

        $sUnclaimed = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-1003',
            'first_name' => 'Cara',
            'last_name' => 'Reyes',
            'grade_level' => 'Grade 11',
            'section' => 'HUMSS-B',
            'is_active' => true,
        ]);

        // Excluded: inactive & soft-deleted students
        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-1004',
            'first_name' => 'Inactive',
            'last_name' => 'User',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => false,
        ]);

        $trashedStudent = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-1005',
            'first_name' => 'Trashed',
            'last_name' => 'Student',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);
        $trashedStudent->delete();

        StudentClaim::create([
            'reference_number' => 'CLM-SCAL-001',
            'campaign_id' => $campaign->id,
            'student_id' => $sClaimed->id,
            'school_year_id' => $sy->id,
            'status' => ClaimStatus::CLAIMED,
            'released_by' => $head->id,
            'claimed_at' => now(),
        ]);

        StudentClaim::create([
            'reference_number' => 'CLM-SCAL-002',
            'campaign_id' => $campaign->id,
            'student_id' => $sPartial->id,
            'school_year_id' => $sy->id,
            'status' => ClaimStatus::PARTIAL,
            'released_by' => $head->id,
            'claimed_at' => now(),
        ]);

        // Soft-deleted claim must not count toward claimed/partial
        $deletedClaim = StudentClaim::create([
            'reference_number' => 'CLM-SCAL-003',
            'campaign_id' => $campaign->id,
            'student_id' => $sUnclaimed->id,
            'school_year_id' => $sy->id,
            'status' => ClaimStatus::CLAIMED,
            'released_by' => $head->id,
            'claimed_at' => now(),
        ]);
        $deletedClaim->delete();

        DB::flushQueryLog();
        DB::enableQueryLog();

        $summary = app(FreeSupplyProgressService::class)->campaignSummary($campaign);
        $queries = DB::getQueryLog();

        DB::disableQueryLog();

        $this->assertCount(1, $queries, 'campaignSummary() must execute a single SQL aggregate query.');
        $this->assertSame(3, $summary['total_eligible']);
        $this->assertSame(1, $summary['claimed']);
        $this->assertSame(1, $summary['partial']);
        $this->assertSame(1, $summary['unclaimed']);
        $this->assertSame(33.3, $summary['completion_rate']);
        $this->assertCount(2, $summary['by_grade_section']);
    }

    public function test_maintenance_and_active_school_year_caches_invalidate_immediately_on_updates(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $sy1 = $this->seedActiveSy('SY 2026-2027');
        $sy2 = SchoolYear::create([
            'name' => 'SY 2027-2028',
            'starts_at' => '2027-06-01',
            'ends_at' => '2028-05-31',
            'is_active' => false,
            'is_archived' => false,
        ]);

        // Warm both caches
        $this->assertFalse(SystemSetting::maintenanceState()['enabled']);
        $this->assertSame($sy1->id, SchoolYear::activeId());

        // Enabling maintenance flushes cache automatically
        SystemSetting::updateOrCreate(
            ['key' => 'maintenance_mode_enabled'],
            ['value' => '1', 'group' => 'maintenance', 'type' => 'boolean', 'updated_by' => $admin->id]
        );
        $this->assertTrue(SystemSetting::maintenanceState()['enabled']);

        // Activating a new school year via Admin controller flushes active SY cache
        $this->actingAs($admin)
            ->patch("/admin/school-years/{$sy2->id}/activate")
            ->assertRedirect();

        $this->assertSame($sy2->id, SchoolYear::activeId());
        $this->assertSame('SY 2027-2028', SchoolYear::active()?->name);
    }

    public function test_report_export_service_streams_csv_cleanly_for_all_report_types(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $cat = Category::create(['name' => 'Paper Supplies', 'slug' => 'paper-supplies', 'is_active' => true]);
        $product = Product::create([
            'category_id' => $cat->id,
            'sku' => 'SKU-STRM-01',
            'name' => 'Bond Paper A4',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'ream',
            'cost_price' => 150.00,
            'selling_price' => 200.00,
            'stock_quantity' => 50,
            'min_stock_level' => 10,
            'is_active' => true,
        ]);

        $shift = PosShift::create([
            'shift_number' => 'SHF-STRM-01',
            'user_id' => $head->id,
            'school_year_id' => $sy->id,
            'opened_at' => now(),
            'opening_cash' => 1000,
            'expected_cash' => 1200,
            'status' => PosShiftStatus::OPEN,
        ]);

        PosSale::create([
            'receipt_number' => 'OR-STRM-001',
            'pos_shift_id' => $shift->id,
            'cashier_id' => $head->id,
            'school_year_id' => $sy->id,
            'customer_name' => 'Juan Dela Cruz',
            'subtotal' => 200,
            'total_amount' => 200,
            'amount_tendered' => 200,
            'change_amount' => 0,
            'status' => PosSaleStatus::COMPLETED,
        ]);

        StockMovement::create([
            'product_id' => $product->id,
            'school_year_id' => $sy->id,
            'performed_by' => $head->id,
            'movement_type' => StockMovementType::STOCK_IN,
            'quantity_change' => 50,
            'balance_before' => 0,
            'balance_after' => 50,
            'reference_number' => 'SI-STRM-001',
        ]);

        $dept = Department::create([
            'name' => 'Registrar Office',
            'code' => 'REG',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);

        $req = Requisition::create([
            'reference_number' => 'REQ-STRM-001',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Ms. Santos',
            'status' => RequisitionStatus::RELEASED,
            'released_by' => $head->id,
            'released_at' => now(),
            'received_by_name' => 'Ms. Santos',
        ]);

        RequisitionItem::create([
            'requisition_id' => $req->id,
            'product_id' => $product->id,
            'requested_qty' => 4,
            'approved_qty' => 4,
            'released_qty' => 4,
        ]);

        FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Streaming Kit Campaign',
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        $date = now()->format('Y-m-d');
        $expectedTokens = [
            'pos' => 'OR-STRM-001',
            'inventory' => 'SKU-STRM-01',
            'ledger' => 'SI-STRM-001',
            'requisitions' => 'REQ-STRM-001',
            'free_supplies' => 'Streaming Kit Campaign',
        ];

        foreach ($expectedTokens as $type => $token) {
            $resp = $this->actingAs($head)
                ->get("/head/reports/export-csv?type={$type}&date_from={$date}&date_to={$date}&school_year_id={$sy->id}");

            $resp->assertOk();
            $content = $resp->streamedContent();
            $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
            $this->assertStringContainsString($token, $content);
        }
    }

    public function test_prune_workspace_notifications_command_deletes_expired_and_preserves_recent(): void
    {
        $user = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $makeNotification = static function (string $key, ?string $readAt, string $createdAt) use ($user): WorkspaceNotification {
            $n = WorkspaceNotification::create([
                'user_id' => $user->id,
                'category' => 'system',
                'tone' => 'emerald',
                'icon' => 'bell',
                'title_key' => $key,
                'body_key' => $key,
                'read_at' => $readAt,
            ]);

            DB::table('workspace_notifications')
                ->where('id', $n->id)
                ->update(['created_at' => $createdAt, 'updated_at' => $createdAt]);

            return $n;
        };

        $oldRead = $makeNotification('old.read', now()->subDays(95)->toDateTimeString(), now()->subDays(100)->toDateTimeString());
        $recentRead = $makeNotification('recent.read', now()->subDays(5)->toDateTimeString(), now()->subDays(10)->toDateTimeString());
        $oldUnread = $makeNotification('old.unread', null, now()->subDays(200)->toDateTimeString());
        $recentUnread = $makeNotification('recent.unread', null, now()->subDays(30)->toDateTimeString());

        $this->artisan('stocksync:prune-notifications', ['--days' => 90, '--unread-days' => 180])
            ->assertSuccessful();

        $this->assertDatabaseMissing('workspace_notifications', ['id' => $oldRead->id]);
        $this->assertDatabaseMissing('workspace_notifications', ['id' => $oldUnread->id]);
        $this->assertDatabaseHas('workspace_notifications', ['id' => $recentRead->id]);
        $this->assertDatabaseHas('workspace_notifications', ['id' => $recentUnread->id]);

        $this->assertTrue(
            ActivityLog::query()
                ->where('module', 'system')
                ->where('action', 'scheduled_prune_notifications')
                ->exists()
        );
    }

    public function test_sql_like_and_ph_date_sargable_helpers(): void
    {
        $this->assertNull(SqlLike::contains('   '));
        $this->assertSame('%100\%\_kit\\\\a%', SqlLike::contains('  100%_kit\\a  '));

        [$start, $end] = PhDate::todayRange();
        $this->assertSame('00:00:00', $start->format('H:i:s'));
        $this->assertSame('23:59:59', $end->format('H:i:s'));

        $this->assertSame('2026-12-26 00:00:00', PhDate::dayStart('2026-12-26')?->format('Y-m-d H:i:s'));
        $this->assertSame('2026-12-26 23:59:59', PhDate::dayEnd('2026-12-26')?->format('Y-m-d H:i:s'));
        $this->assertNull(PhDate::dayStart('not-a-date'));
        $this->assertNull(PhDate::dayEnd('12/26/2026'));
    }
}
