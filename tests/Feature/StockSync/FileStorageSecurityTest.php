<?php

namespace Tests\Feature\StockSync;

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
use App\Models\StaffModulePermission;
use App\Models\Student;
use App\Models\StudentClaim;
use App\Models\User;
use App\Services\Admin\RecycleBinService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class FileStorageSecurityTest extends TestCase
{
    use RefreshDatabase;

    private const VALID_PNG_DATA_URI = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    private function seedActiveSy(): SchoolYear
    {
        return SchoolYear::create([
            'name' => '2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-04-30',
            'is_active' => true,
        ]);
    }

    private function makeStaff(array $perms = []): User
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
        ], $perms));

        return $staff;
    }

    public function test_requisition_and_claim_signatures_are_stored_privately_validated_and_rbac_protected(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $sy = $this->seedActiveSy();
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $releaser = $this->makeStaff([
            'can_release_dept_requisitions' => true,
            'can_release_free_supplies' => true,
        ]);
        $unrelatedStaff = $this->makeStaff(['can_access_pos' => true]);

        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);
        $officeItem = Product::create([
            'category_id' => $cat->id,
            'sku' => 'OFF-SEC-1',
            'name' => 'Bond Paper',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 200,
            'selling_price' => 0,
            'stock_quantity' => 5,
            'min_stock_level' => 1,
            'is_active' => true,
        ]);
        $kitItem = Product::create([
            'category_id' => $cat->id,
            'sku' => 'KIT-SEC-1',
            'name' => 'Starter Notebook',
            'product_type' => ProductType::FREE_STUDENT_KIT,
            'unit_of_measure' => 'pcs',
            'cost_price' => 25,
            'selling_price' => 0,
            'stock_quantity' => 5,
            'min_stock_level' => 1,
            'is_active' => true,
        ]);

        $dept = Department::create([
            'name' => 'Registrar',
            'code' => 'REG',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);
        $req = Requisition::create([
            'reference_number' => 'REQ-SEC-001',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Ms. Cruz',
            'status' => RequisitionStatus::APPROVED,
        ]);
        RequisitionItem::create([
            'requisition_id' => $req->id,
            'product_id' => $officeItem->id,
            'requested_qty' => 2,
            'approved_qty' => 2,
            'released_qty' => 0,
        ]);

        // 1. Reject spoofed non-PNG base64 payload (magic-byte check)
        $spoofedPng = 'data:image/png;base64,'.base64_encode('<?php echo "evil"; ?>'.str_repeat('A', 120));
        $this->actingAs($releaser)
            ->post("/staff/requisitions/{$req->id}/release", [
                'received_by_name' => 'Ms. Cruz',
                'verification_method' => 'signature',
                'signature_data' => $spoofedPng,
            ])
            ->assertSessionHasErrors('signature_data');
        $this->assertEmpty(Storage::disk('local')->allFiles());
        $this->assertEmpty(Storage::disk('public')->allFiles());

        // 2. Failed stock check does NOT leave an orphaned signature PNG on disk
        $officeItem->update(['stock_quantity' => 1]);
        $this->actingAs($releaser)
            ->post("/staff/requisitions/{$req->id}/release", [
                'received_by_name' => 'Ms. Cruz',
                'verification_method' => 'signature',
                'signature_data' => self::VALID_PNG_DATA_URI,
            ])
            ->assertSessionHasErrors('items');
        $this->assertEmpty(Storage::disk('local')->allFiles());

        // 3. Valid release saves signature strictly on private 'local' disk (never 'public')
        $officeItem->update(['stock_quantity' => 5]);
        $this->actingAs($releaser)
            ->post("/staff/requisitions/{$req->id}/release", [
                'received_by_name' => 'Ms. Cruz',
                'verification_method' => 'signature',
                'signature_data' => self::VALID_PNG_DATA_URI,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $req->refresh();
        $this->assertNotNull($req->signature_path);
        Storage::disk('local')->assertExists($req->signature_path);
        Storage::disk('public')->assertMissing($req->signature_path);

        // 4. RBAC checks on /media/requisitions/{req}/signature
        $reqSigUrl = "/media/requisitions/{$req->id}/signature";
        auth()->logout();
        $this->get($reqSigUrl)->assertRedirect('/login');
        $this->actingAs($unrelatedStaff)->get($reqSigUrl)->assertForbidden();
        $this->actingAs($releaser)
            ->get($reqSigUrl)
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png')
            ->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->actingAs($head)->get($reqSigUrl)->assertOk();
        $this->actingAs($admin)->get($reqSigUrl)->assertOk();

        // 5. Student free-kit signature stored privately + RBAC protected
        $student = Student::create([
            'school_year_id' => $sy->id,
            'student_number' => '2026-SEC-01',
            'lrn' => '109876543211',
            'first_name' => 'Ana',
            'last_name' => 'Santos',
            'grade_level' => 'Grade 11',
            'strand' => 'STEM',
            'section' => 'A',
            'is_active' => true,
        ]);
        $campaign = FreeSupplyCampaign::create([
            'school_year_id' => $sy->id,
            'name' => 'Security Kit',
            'is_active' => true,
            'created_by' => $head->id,
        ]);
        FreeSupplyCampaignItem::create([
            'campaign_id' => $campaign->id,
            'product_id' => $kitItem->id,
            'quantity_per_student' => 1,
        ]);

        $this->actingAs($releaser)
            ->post('/staff/free-supplies/release', [
                'campaign_id' => $campaign->id,
                'student_id' => $student->id,
                'received_by_name' => 'Parent Santos',
                'signature_data' => self::VALID_PNG_DATA_URI,
                'items' => [['product_id' => $kitItem->id, 'quantity' => 1]],
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $claim = StudentClaim::where('student_id', $student->id)->firstOrFail();
        Storage::disk('local')->assertExists($claim->signature_path);
        Storage::disk('public')->assertMissing($claim->signature_path);

        $claimSigUrl = "/media/claims/{$claim->id}/signature";
        auth()->logout();
        $this->get($claimSigUrl)->assertRedirect('/login');
        $this->actingAs($unrelatedStaff)->get($claimSigUrl)->assertForbidden();
        $this->actingAs($releaser)->get($claimSigUrl)->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->actingAs($head)->get($claimSigUrl)->assertOk();
        $this->actingAs($admin)->get($claimSigUrl)->assertOk();
    }

    public function test_user_avatars_are_stored_privately_and_recycle_bin_purge_cleans_up_files(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $user = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
        ]);

        // 1. Guest blocked from /media/avatar
        $this->get('/media/avatar')->assertRedirect('/login');

        // 2. Avatar upload saves to private 'local' disk (never 'public')
        $avatar = UploadedFile::fake()->image('head.png', 100, 100);
        $this->actingAs($user)
            ->post('/settings/profile', [
                'name' => $user->name,
                'email' => $user->email,
                'avatar' => $avatar,
            ])
            ->assertRedirect();

        $user->refresh();
        $this->assertNotNull($user->avatar);
        Storage::disk('local')->assertExists($user->avatar);
        Storage::disk('public')->assertMissing($user->avatar);

        $this->actingAs($user)
            ->get('/media/avatar')
            ->assertOk()
            ->assertHeader('Content-Type', 'image/png')
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        // 3. Permanent Recycle Bin purge cleans up User avatar (local) & Product image (public)
        $avatarPath = $user->avatar;
        $user->delete();

        $cat = Category::create(['name' => 'Purge Cat', 'slug' => 'purge-cat', 'is_active' => true]);
        Storage::disk('public')->put('products/orphan.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='));
        $product = Product::create([
            'category_id' => $cat->id,
            'sku' => 'PURGE-01',
            'name' => 'Orphan Product',
            'image_path' => 'products/orphan.png',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 0,
            'min_stock_level' => 1,
            'is_active' => true,
        ]);
        $product->delete();

        $recycleBin = app(RecycleBinService::class);
        $this->assertTrue($recycleBin->safeForceDelete($user->fresh()));
        $this->assertTrue($recycleBin->safeForceDelete($product->fresh()));

        Storage::disk('local')->assertMissing($avatarPath);
        Storage::disk('public')->assertMissing('products/orphan.png');
    }
}
