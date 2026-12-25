<?php

namespace Tests\Feature\StockSync;

use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class RateLimitingHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_workspace_api_traffic_does_not_collide_with_pos_void_bucket(): void
    {
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        StaffModulePermission::create([
            'user_id' => $staff->id,
            'can_access_pos' => true,
            'can_release_free_supplies' => false,
            'can_release_dept_requisitions' => false,
            'can_encode_dept_requisitions' => false,
            'can_stock_in' => false,
        ]);

        // Hit workspace search & notifications 20 times (exceeding pos-void's 15/min cap if buckets collided)
        for ($i = 0; $i < 12; $i++) {
            $this->actingAs($staff)->getJson('/api/search?q=pen')->assertOk();
        }
        for ($i = 0; $i < 8; $i++) {
            $this->actingAs($staff)->getJson('/api/notifications')->assertOk();
        }

        // First call to POS void route must NOT be 429 (validation error 422/302 expected on missing payload)
        $response = $this->actingAs($staff)->postJson('/staff/pos/sales/00000000-0000-0000-0000-000000000000/void', []);
        $this->assertNotSame(429, $response->getStatusCode());
    }

    public function test_forgot_password_throttles_by_email_across_different_ips(): void
    {
        Notification::fake();
        $user = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $other = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);

        for ($i = 1; $i <= 3; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$i}"])
                ->post('/forgot-password', ['email' => $user->email])
                ->assertStatus(302);
        }

        // 4th attempt for the same email from a brand-new IP must be throttled (429)
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.99'])
            ->post('/forgot-password', ['email' => $user->email])
            ->assertStatus(429);

        // Another user from another IP is NOT blocked
        $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.100'])
            ->post('/forgot-password', ['email' => $other->email])
            ->assertStatus(302);
    }

    public function test_password_protected_endpoints_enforce_account_security_rate_limit(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($head)
                ->put('/settings/password', [
                    'current_password' => 'wrong-password',
                    'password' => 'NewPass@2026',
                    'password_confirmation' => 'NewPass@2026',
                ])
                ->assertSessionHasErrors('current_password');
        }

        // 6th attempt within 1 minute hits 429
        $this->actingAs($head)
            ->put('/settings/password', [
                'current_password' => 'wrong-password',
                'password' => 'NewPass@2026',
                'password_confirmation' => 'NewPass@2026',
            ])
            ->assertStatus(429);
    }

    public function test_public_portal_tracking_lookup_is_rate_limited_per_ip(): void
    {
        for ($i = 0; $i < 30; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.10'])
                ->get('/request-supplies?ref=REQ-ENUM-'.$i)
                ->assertOk();
        }

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.10'])
            ->get('/request-supplies?ref=REQ-ENUM-31')
            ->assertStatus(429);

        // Different IP still succeeds
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.11'])
            ->get('/request-supplies?ref=REQ-ENUM-31')
            ->assertOk();
    }

    public function test_pos_override_pin_locks_target_head_across_multiple_staff_accounts(): void
    {
        SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $head = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
            'override_pin' => Hash::make('654321'),
        ]);
        $staffA = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $staffB = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $staffC = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);

        $cat = Category::create(['name' => 'School', 'slug' => 'school', 'is_active' => true]);
        $prod = Product::create([
            'category_id' => $cat->id,
            'sku' => 'RL-POS-01',
            'name' => 'Notebook',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 20,
            'stock_quantity' => 50,
            'min_stock_level' => 5,
            'is_active' => true,
        ]);

        app(OpenPosShiftAction::class)->execute(500, $staffA);
        $sale = app(ProcessPosSaleAction::class)->execute([
            'customer_name' => 'Student',
            'amount_tendered' => 20,
            'items' => [['product_id' => $prod->id, 'quantity' => 1]],
        ], $staffA);

        $voidAction = app(VoidPosSaleAction::class);

        // 5 failed attempts from Staff A + 5 failed attempts from Staff B = 10 total against Head
        foreach ([$staffA, $staffB] as $attacker) {
            for ($i = 0; $i < 5; $i++) {
                try {
                    $voidAction->executeWithOverridePin($sale->id, $head->id, '000000', 'Guess', $attacker);
                    $this->fail('Expected invalid PIN ValidationException.');
                } catch (ValidationException) {
                    // expected
                }
            }
        }

        // Staff C targeting the SAME Head is now immediately locked out even with 0 prior attempts
        try {
            $voidAction->executeWithOverridePin($sale->id, $head->id, '654321', 'Third staff attempt', $staffC);
            $this->fail('Expected target-head lockout ValidationException.');
        } catch (ValidationException $e) {
            $this->assertStringContainsString('Too many failed Head Override PIN attempts', $e->errors()['override_pin'][0] ?? '');
        }

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staffC->id,
            'module' => 'pos',
            'action' => 'override_pin_locked',
        ]);
    }
}
