<?php

namespace Tests\Feature\StockSync;

use App\Actions\FreeSupplies\ReleaseStudentKitAction;
use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Requisition\CreateRequisitionAction;
use App\Enums\AdjustmentStatus;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class FinalSecurityHardeningTest extends TestCase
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

    public function test_head_activity_logs_strip_ip_user_agent_and_raw_uuids_from_ui_and_csv(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $secretTargetUuid = (string) Str::uuid();
        $secretPropUuid = (string) Str::uuid();

        ActivityLog::create([
            'user_id' => $staff->id,
            'module' => 'pos',
            'action' => 'sale_voided',
            'auditable_type' => 'App\\Models\\PosSale',
            'auditable_id' => $secretTargetUuid,
            'description' => 'Voided POS receipt POS-20261226-ABC123.',
            'ip_address' => '198.51.100.77',
            'user_agent' => 'SecretBrowserAgent/9.9',
            'properties' => [
                'mode' => 'override_pin',
                'approved_by' => $head->name,
                'approved_by_id' => $secretPropUuid,
            ],
        ]);

        $this->actingAs($head)
            ->get('/head/activity-logs')
            ->assertOk()
            ->assertSee('Voided POS receipt POS-20261226-ABC123.')
            ->assertDontSee('198.51.100.77')
            ->assertDontSee('SecretBrowserAgent/9.9')
            ->assertDontSee($secretTargetUuid)
            ->assertDontSee($secretPropUuid)
            ->assertDontSee('App\\\\Models\\\\PosSale');

        $csv = $this->actingAs($head)->get('/head/activity-logs/export-csv');
        $csv->assertOk();
        $body = $csv->streamedContent();
        $this->assertStringContainsString('Voided POS receipt POS-20261226-ABC123.', $body);
        $this->assertStringNotContainsString('198.51.100.77', $body);
        $this->assertStringNotContainsString($secretTargetUuid, $body);
        $this->assertStringNotContainsString($secretPropUuid, $body);
    }

    public function test_recycle_bin_audit_logs_record_human_readable_label_instead_of_raw_uuid(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $cat = Category::create(['name' => 'Notebooks', 'slug' => 'notebooks', 'is_active' => true]);
        $prod = Product::create([
            'category_id' => $cat->id,
            'sku' => 'NB-CLEAN-01',
            'name' => 'Spiral Notebook',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 15,
            'selling_price' => 25,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);
        $prod->delete();

        $this->actingAs($admin)
            ->post("/admin/recycle-bin/product/{$prod->id}/restore")
            ->assertRedirect();

        $log = ActivityLog::where('module', 'recycle_bin')
            ->where('action', 'restored_record')
            ->latest()
            ->first();

        $this->assertNotNull($log);
        $this->assertStringContainsString('NB-CLEAN-01 — Spiral Notebook', $log->description);
        $this->assertStringNotContainsString($prod->id, $log->description);
    }

    public function test_backup_restore_requires_current_password_and_upload_blocks_tee_escape(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::ADMIN,
            'is_active' => true,
            'password' => Hash::make('AdminPass!2026'),
        ]);

        // Upload blocks \T / tee client file-write directives and inline semicolon escapes
        $teeSql = UploadedFile::fake()->createWithContent('malicious.sql', "SELECT 1; \\T /tmp/pwn.php\n");
        $this->actingAs($admin)
            ->post('/admin/backups/upload', ['backup_file' => $teeSql])
            ->assertRedirect()
            ->assertSessionHas('error');

        // Restore requires current_password even when confirm_text === RESTORE
        $backupDir = storage_path('app/backups');
        File::ensureDirectoryExists($backupDir);
        $filename = 'test_pw_guard_'.Str::lower(Str::random(6)).'.sql';
        $fullPath = $backupDir.DIRECTORY_SEPARATOR.$filename;

        try {
            File::put($fullPath, "SELECT 1;\n");
            File::put($fullPath.'.sha256', hash_file('sha256', $fullPath));

            $this->actingAs($admin)
                ->post("/admin/backups/{$filename}/restore", [
                    'confirm_text' => 'RESTORE',
                    'password' => 'WrongPassword!123',
                ])
                ->assertSessionHasErrors('password');
        } finally {
            File::delete([$fullPath, $fullPath.'.sha256']);
        }
    }

    public function test_bulk_archive_and_recycle_bin_bulk_endpoints_enforce_max_100_limit(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $tooManyIds = array_map(fn () => (string) Str::uuid(), range(1, 101));
        $tooManyEntries = array_map(fn ($id) => ['type' => 'product', 'id' => $id], $tooManyIds);

        $this->actingAs($head)
            ->post('/head/inventory/products/bulk-archive', ['ids' => $tooManyIds])
            ->assertSessionHasErrors('ids');

        $this->actingAs($head)
            ->post('/head/students/bulk-archive', ['ids' => $tooManyIds])
            ->assertSessionHasErrors('ids');

        $this->actingAs($admin)
            ->post('/admin/recycle-bin/bulk-restore', ['items' => $tooManyEntries])
            ->assertSessionHasErrors('items');

        $this->actingAs($admin)
            ->post('/admin/recycle-bin/bulk-purge', ['items' => $tooManyEntries])
            ->assertSessionHasErrors('items');
    }

    public function test_soft_delete_guards_block_archiving_active_department_or_linked_product_and_campaign_item_desync(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);

        $dept = Department::create([
            'name' => 'Science Dept',
            'code' => 'SCI',
            'access_pin_hash' => Hash::make('123456'),
            'pin_expires_at' => now()->addDays(90),
            'is_active' => true,
        ]);

        $officeItem = Product::create([
            'category_id' => $cat->id,
            'sku' => 'OFF-001',
            'name' => 'Bond Paper',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 200,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        app(CreateRequisitionAction::class)->execute($dept, [
            'requester_name' => 'Teacher A',
            'purpose' => 'Exams',
            'items' => [['product_id' => $officeItem->id, 'quantity' => 2]],
        ]);

        // Archiving department or product with active requisition is blocked
        $this->actingAs($head)
            ->delete("/head/departments/{$dept->id}")
            ->assertRedirect()
            ->assertSessionHas('error');
        $this->assertNull($dept->fresh()->deleted_at);

        $this->actingAs($head)
            ->delete("/head/inventory/products/{$officeItem->id}")
            ->assertRedirect()
            ->assertSessionHas('error');
        $this->assertNull($officeItem->fresh()->deleted_at);

        // Campaign item with existing student claims cannot be removed or reduced below claimed_qty
        $kitItem = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-001',
            'name' => 'Kit Notebook',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 20,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $kitItem2 = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-002',
            'name' => 'Kit Pencil',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 0,
            'stock_quantity' => 20,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $student = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-9901',
            'first_name' => 'Ana',
            'last_name' => 'Santos',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);

        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'G11 Starter Kit',
            'target_grade_level' => 'Grade 11',
            'is_active' => true,
            'created_by' => $head->id,
        ]);

        FreeSupplyCampaignItem::create([
            'campaign_id' => $campaign->id,
            'product_id' => $kitItem->id,
            'quantity_per_student' => 3,
        ]);

        app(ReleaseStudentKitAction::class)->execute($campaign->id, $student->id, [
            ['product_id' => $kitItem->id, 'quantity' => 3],
        ], 'Released', $staff);

        // Removing claimed kitItem fails validation
        $this->actingAs($head)
            ->put("/head/free-supplies/{$campaign->id}", [
                'name' => 'G11 Starter Kit',
                'target_grade_level' => 'Grade 11',
                'items' => [['product_id' => $kitItem2->id, 'quantity_per_student' => 1]],
            ])
            ->assertSessionHasErrors('items');

        // Bounded claims endpoint returns pagination meta & supports status filter
        $this->actingAs($head)
            ->getJson("/head/free-supplies/{$campaign->id}/claims?status=claimed&per_page=10")
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonFragment(['student_number' => '2026-9901', 'status' => 'claimed']);
    }

    public function test_public_portal_ip_pin_limiter_stops_multi_department_lockout_griefing(): void
    {
        $this->seedActiveSy();
        $cat = Category::create(['name' => 'Office', 'slug' => 'office', 'is_active' => true]);
        $item = Product::create([
            'category_id' => $cat->id,
            'sku' => 'PAPER-01',
            'name' => 'Paper',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 100,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $depts = [];
        for ($i = 1; $i <= 3; $i++) {
            $depts[] = Department::create([
                'name' => "Dept {$i}",
                'code' => "D0{$i}",
                'access_pin_hash' => Hash::make('999999'),
                'pin_expires_at' => now()->addDays(90),
                'is_active' => true,
            ]);
        }

        // 8 failed attempts across Dept 1 & Dept 2 from same IP trips cross-department IP limiter before Dept 3 can be locked
        for ($attempt = 0; $attempt < 8; $attempt++) {
            $targetDept = $depts[$attempt < 4 ? 0 : 1];
            $this->post('/request-supplies', [
                'department_id' => $targetDept->id,
                'access_pin' => '000000',
                'requester_name' => 'Griefer',
                'items' => [['product_id' => $item->id, 'quantity' => 1]],
            ])->assertSessionHasErrors('access_pin');
        }

        // 9th attempt against untouched Dept 3 is blocked by IP limiter without incrementing Dept 3's failed_pin_attempts
        $this->post('/request-supplies', [
            'department_id' => $depts[2]->id,
            'access_pin' => '000000',
            'requester_name' => 'Griefer',
            'items' => [['product_id' => $item->id, 'quantity' => 1]],
        ])->assertSessionHasErrors('access_pin');

        $this->assertSame(0, (int) $depts[2]->fresh()->failed_pin_attempts);
        $this->assertNull($depts[2]->fresh()->pin_locked_until);
    }

    public function test_pos_void_request_prevents_duplicate_pending_requests(): void
    {
        $this->seedActiveSy();
        $cat = Category::create(['name' => 'POS', 'slug' => 'pos', 'is_active' => true]);
        $prod = Product::create([
            'category_id' => $cat->id,
            'sku' => 'PEN-V1',
            'name' => 'Blue Pen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 10,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $staff->id,
            'can_access_pos' => true,
            'can_stock_in' => false,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_release_free_supplies' => false,
        ]);

        app(OpenPosShiftAction::class)->execute(100, $staff);
        $sale = app(ProcessPosSaleAction::class)->execute([
            'customer_name' => 'Student',
            'amount_tendered' => 20,
            'items' => [['product_id' => $prod->id, 'quantity' => 1]],
        ], $staff);

        $this->actingAs($staff)
            ->post("/staff/pos/sales/{$sale->id}/void", ['mode' => 'request', 'reason' => 'Wrong item'])
            ->assertRedirect()
            ->assertSessionHas('info');

        $this->actingAs($staff)
            ->post("/staff/pos/sales/{$sale->id}/void", ['mode' => 'request', 'reason' => 'Duplicate click'])
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertSame(
            1,
            PosVoidRequest::where('pos_sale_id', $sale->id)->where('status', AdjustmentStatus::PENDING)->count()
        );
    }
}
