<?php

namespace Tests\Feature\StockSync;

use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Department;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\Student;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class GlobalSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_cannot_access_global_search(): void
    {
        $this->get('/api/search?q=ballpen')->assertRedirect('/login');
    }

    public function test_head_global_search_returns_products_students_and_departments(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Writing Supplies', 'slug' => 'writing-supplies', 'is_active' => true]);

        Product::create([
            'category_id' => $category->id,
            'sku' => 'SKU-GLOBAL-01',
            'barcode' => '8800112233',
            'name' => 'Global Test Ballpen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 10,
            'stock_quantity' => 50,
            'min_stock_level' => 10,
            'is_active' => true,
        ]);

        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => 'GLB-2026-001',
            'first_name' => 'Global',
            'last_name' => 'Learner',
            'grade_level' => 'Grade 11',
            'section' => 'STEM-A',
            'is_active' => true,
        ]);

        Department::create([
            'name' => 'Global Science Dept',
            'code' => 'GLB-SCI',
            'access_pin_hash' => Hash::make('123456'),
            'is_active' => true,
        ]);

        $response = $this->actingAs($head)->getJson('/api/search?q=Global');

        $response->assertOk();
        $keys = collect($response->json('groups'))->pluck('key')->all();

        $this->assertContains('products', $keys);
        $this->assertContains('students', $keys);
        $this->assertContains('departments', $keys);
    }

    public function test_staff_global_search_strictly_respects_permission_matrix(): void
    {
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $staff->id,
            'can_access_pos' => false,
            'can_stock_in' => true,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_release_free_supplies' => false,
        ]);

        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'Paper', 'slug' => 'paper', 'is_active' => true]);

        Product::create([
            'category_id' => $category->id,
            'sku' => 'PERM-999',
            'name' => 'Permission Bond Paper',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'ream',
            'cost_price' => 100,
            'selling_price' => 150,
            'stock_quantity' => 20,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        Student::create([
            'school_year_id' => $sy->id,
            'student_number' => 'PERM-STU-1',
            'first_name' => 'Permission',
            'last_name' => 'Student',
            'grade_level' => 'Grade 10',
            'section' => 'A',
            'is_active' => true,
        ]);

        $response = $this->actingAs($staff)->getJson('/api/search?q=Permission');

        $response->assertOk();
        $keys = collect($response->json('groups'))->pluck('key')->all();

        $this->assertContains('stock_products', $keys);
        $this->assertNotContains('pos_products', $keys);
        $this->assertNotContains('free_students', $keys);
    }

    public function test_admin_global_search_stays_isolated_to_admin_routes(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'name' => 'SuperAdmin Sentinel', 'is_active' => true]);

        $response = $this->actingAs($admin)->getJson('/api/search?q=Sentinel');

        $response->assertOk();
        $hrefs = collect($response->json('groups'))
            ->flatMap(fn ($g) => collect($g['items'])->pluck('href'))
            ->all();

        $this->assertNotEmpty($hrefs);
        foreach ($hrefs as $href) {
            $this->assertStringStartsWith('/admin/', $href);
        }
    }
}
