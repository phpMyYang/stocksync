<?php

namespace Tests\Feature\StockSync;

use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Jobs\ImportStudentsJob;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ValidationSyncHardeningTest extends TestCase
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

    public function test_auth_and_profile_normalize_uppercase_emails_and_enforce_phone_and_avatar_rules(): void
    {
        Notification::fake();
        Storage::fake('public');

        $user = User::factory()->create([
            'role' => UserRole::HEAD,
            'email' => 'head.user@school.edu.ph',
            'password' => Hash::make('StrongPass@2026'),
            'is_active' => true,
        ]);

        // 1. Login normalizes mixed-case + padded email
        $this->post('/login', [
            'email' => '  HEAD.USER@School.EDU.PH  ',
            'password' => 'StrongPass@2026',
        ])->assertRedirect('/head/dashboard');

        // 2. Profile rejects invalid contact characters and unsupported avatar mime
        $badAvatar = UploadedFile::fake()->create('avatar.svg', 10, 'image/svg+xml');
        $this->actingAs($user)
            ->post('/settings/profile', [
                'name' => 'Head User',
                'email' => 'HEAD.USER@School.EDU.PH',
                'contact_number' => 'INVALID-PHONE-ABC',
                'avatar' => $badAvatar,
            ])
            ->assertSessionHasErrors(['contact_number', 'avatar']);

        // 3. Profile normalizes uppercase email cleanly instead of failing lowercase rule
        $this->actingAs($user)
            ->post('/settings/profile', [
                'name' => '  Updated Head  ',
                'email' => '  NEW.HEAD@School.EDU.PH  ',
                'contact_number' => '  +63 (917) 555-0100  ',
            ])
            ->assertRedirect(route('verification.notice'));

        $user->refresh();
        $this->assertSame('Updated Head', $user->name);
        $this->assertSame('new.head@school.edu.ph', $user->email);
        $this->assertSame('+63 (917) 555-0100', $user->contact_number);
    }

    public function test_admin_head_and_pos_enforce_phone_regex_sql_extension_and_numeric_upper_bounds(): void
    {
        $sy = $this->seedActiveSy();
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = $this->createStaffWithPermissions(['can_access_pos' => true]);

        // 1. Admin backup upload enforces .sql extension via validation
        $txtFile = UploadedFile::fake()->createWithContent('not_sql.txt', 'SELECT 1;');
        $this->actingAs($admin)
            ->post('/admin/backups/upload', ['backup_file' => $txtFile])
            ->assertSessionHasErrors('backup_file');

        // 2. Admin settings rejects non-phone mobile/telephone characters
        $this->actingAs($admin)
            ->post('/admin/settings', [
                'school_name' => 'StockSync Academy',
                'school_mobile' => 'call-me-now',
                'school_telephone' => 'office-line',
                'portal_turnstile_enabled' => false,
                'portal_max_pin_attempts' => 5,
                'portal_lockout_minutes' => 15,
                'portal_pin_expiry_days' => 90,
                'recycle_bin_retention_days' => 30,
            ])
            ->assertSessionHasErrors(['school_mobile', 'school_telephone']);

        // 3. Core account & Staff reject invalid contact_number characters
        $this->actingAs($admin)
            ->post('/admin/accounts', [
                'name' => 'Bad Phone Head',
                'email' => 'badphone@school.edu.ph',
                'contact_number' => 'not-a-number',
                'role' => UserRole::HEAD->value,
                'password' => 'StrongPass@2026',
                'password_confirmation' => 'StrongPass@2026',
            ])
            ->assertSessionHasErrors('contact_number');

        $this->actingAs($head)
            ->post('/head/staff', [
                'name' => 'Bad Phone Staff',
                'email' => 'badstaff@school.edu.ph',
                'contact_number' => 'abc12345',
                'password' => 'StrongPass@2026',
                'password_confirmation' => 'StrongPass@2026',
            ])
            ->assertSessionHasErrors('contact_number');

        // 4. Supplier phone regex & Product/Stock-In DB-safe numeric upper bounds
        $this->actingAs($head)
            ->post('/head/inventory/suppliers', [
                'name' => 'Acme Supply',
                'phone' => 'invalid-phone',
            ])
            ->assertSessionHasErrors('phone');

        $category = Category::create(['name' => 'Notebooks', 'slug' => 'notebooks', 'is_active' => true]);
        $this->actingAs($head)
            ->post('/head/inventory/products', [
                'category_id' => $category->id,
                'sku' => 'SKU-OVERFLOW',
                'name' => 'Overflow Notebook',
                'product_type' => ProductType::SCHOOL_SUPPLY_SALE->value,
                'unit_of_measure' => 'pcs',
                'cost_price' => 1000000000,
                'selling_price' => 1000000000,
                'initial_stock' => 2000000,
                'min_stock_level' => 2000000,
            ])
            ->assertSessionHasErrors(['cost_price', 'selling_price', 'initial_stock', 'min_stock_level']);

        $product = Product::create([
            'category_id' => $category->id,
            'sku' => 'NB-001',
            'name' => 'Composition Notebook',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 15.00,
            'selling_price' => 25.00,
            'stock_quantity' => 50,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        $this->actingAs($head)
            ->post('/head/inventory/stock-in', [
                'product_id' => $product->id,
                'quantity' => 100001,
                'unit_cost' => 1000000000,
            ])
            ->assertSessionHasErrors(['quantity', 'unit_cost']);

        // 5. POS checkout caps amount_tendered to DB-safe upper bound
        PosShift::create([
            'shift_number' => 'SHF-VAL-001',
            'user_id' => $staff->id,
            'school_year_id' => $sy->id,
            'opened_at' => now(),
            'opening_cash' => 500,
            'expected_cash' => 500,
            'status' => PosShiftStatus::OPEN,
        ]);

        $this->actingAs($staff)
            ->post('/staff/pos/checkout', [
                'amount_tendered' => 1000000000,
                'items' => [['product_id' => $product->id, 'quantity' => 1]],
            ])
            ->assertSessionHasErrors('amount_tendered');
    }

    public function test_student_lrn_and_csv_import_enforce_strict_numeric_and_column_length_bounds(): void
    {
        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        // 1. Direct form rejects non-numeric LRN
        $this->actingAs($head)
            ->post('/head/students', [
                'student_number' => '2026-001',
                'lrn' => 'LRN-ABC123',
                'first_name' => 'Juan',
                'last_name' => 'Dela Cruz',
                'grade_level' => 'Grade 11',
                'strand' => 'STEM',
                'section' => 'St. Luke',
            ])
            ->assertSessionHasErrors('lrn');

        // 2. CSV Import job enforces numeric LRN and max length on all columns
        $batchId = 'val-sync-test-'.uniqid();
        $csvRelPath = "imports/{$batchId}.csv";
        $longFirst = str_repeat('A', 105);
        $longSection = str_repeat('S', 85);

        $csv = implode("\n", [
            'student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section',
            "2026-BAD1,ABC123456789,{$longFirst},,Dela Cruz,,Grade 11,STEM,{$longSection}",
            '2026-OK1,109876543211,Maria,Clara,Santos,,Grade 11,STEM,St. Matthew',
        ])."\n";

        Storage::disk('local')->put($csvRelPath, $csv);

        (new ImportStudentsJob($batchId, $csvRelPath, $sy->id, $head->id))->handle();

        $this->assertDatabaseHas('students', [
            'student_number' => '2026-OK1',
            'lrn' => '109876543211',
        ]);
        $this->assertDatabaseMissing('students', [
            'student_number' => '2026-BAD1',
        ]);

        $statusPath = storage_path("app/imports/reports/status_{$batchId}.json");
        $errorPath = storage_path("app/imports/reports/errors_{$batchId}.csv");
        $this->assertFileExists($statusPath);
        $this->assertFileExists($errorPath);

        $errorCsv = File::get($errorPath);
        $this->assertStringContainsString('lrn must be digits only', $errorCsv);
        $this->assertStringContainsString('first_name exceeds 100 chars', $errorCsv);
        $this->assertStringContainsString('section exceeds 80 chars', $errorCsv);

        File::delete([$statusPath, $errorPath]);
    }

    public function test_free_supply_and_requisition_releases_enforce_receiver_name_and_signature_size_cap(): void
    {
        Storage::fake('public');

        $sy = $this->seedActiveSy();
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $staff = $this->createStaffWithPermissions([
            'can_release_free_supplies' => true,
            'can_release_dept_requisitions' => true,
        ]);

        $category = Category::create(['name' => 'Kits', 'slug' => 'kits', 'is_active' => true]);
        $kitItem = Product::create([
            'category_id' => $category->id,
            'sku' => 'KIT-001',
            'name' => 'Free Ballpen',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 0,
            'stock_quantity' => 50,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        $student = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-7777',
            'lrn' => '109876543299',
            'first_name' => 'Jose',
            'last_name' => 'Rizal',
            'grade_level' => 'Grade 11',
            'strand' => 'STEM',
            'section' => 'St. Paul',
            'is_active' => true,
        ]);

        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Starter Kit 2026',
            'is_active' => true,
            'created_by' => $head->id,
        ]);
        FreeSupplyCampaignItem::create([
            'campaign_id' => $campaign->id,
            'product_id' => $kitItem->id,
            'quantity_per_student' => 2,
        ]);

        $validPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        $oversizedPng = 'data:image/png;base64,'.base64_encode(str_repeat('X', (2 * 1024 * 1024) + 512));

        // 1. Free kit release requires received_by_name (min 2 chars)
        $this->actingAs($staff)
            ->post('/staff/free-supplies/release', [
                'campaign_id' => $campaign->id,
                'student_id' => $student->id,
                'received_by_name' => ' ',
                'signature_data' => $validPng,
                'items' => [['product_id' => $kitItem->id, 'quantity' => 1]],
            ])
            ->assertSessionHasErrors('received_by_name');

        // 2. Free kit release rejects > 2MB signature payload
        $this->actingAs($staff)
            ->post('/staff/free-supplies/release', [
                'campaign_id' => $campaign->id,
                'student_id' => $student->id,
                'received_by_name' => 'Jose Rizal',
                'signature_data' => $oversizedPng,
                'items' => [['product_id' => $kitItem->id, 'quantity' => 1]],
            ])
            ->assertSessionHasErrors('signature_data');

        // 3. Requisition release rejects > 2MB signature payload
        $dept = Department::create([
            'name' => 'Science Dept',
            'code' => 'SCI',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);
        $officeItem = Product::create([
            'category_id' => $category->id,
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
        $req = Requisition::create([
            'reference_number' => 'REQ-VAL-001',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Ms. Science',
            'status' => RequisitionStatus::READY_FOR_PICKUP,
        ]);
        RequisitionItem::create([
            'requisition_id' => $req->id,
            'product_id' => $officeItem->id,
            'requested_qty' => 2,
            'approved_qty' => 2,
            'released_qty' => 0,
        ]);

        $this->actingAs($staff)
            ->post("/staff/requisitions/{$req->id}/release", [
                'received_by_name' => 'Ms. Science',
                'verification_method' => 'signature',
                'signature_data' => $oversizedPng,
            ])
            ->assertSessionHasErrors('signature_data');
    }
}
