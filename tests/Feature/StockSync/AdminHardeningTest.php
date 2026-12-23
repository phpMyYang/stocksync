<?php

namespace Tests\Feature\StockSync;

use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_inactive_user_is_blocked_on_shared_workspace_routes_and_apis(): void
    {
        $inactiveHead = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => false,
        ]);

        $this->actingAs($inactiveHead)
            ->get('/notifications')
            ->assertRedirect(route('login'))
            ->assertSessionHas('warning');

        $this->actingAs($inactiveHead)
            ->getJson('/api/search?q=test')
            ->assertForbidden();
    }

    public function test_admin_can_update_core_account_and_cannot_demote_or_deactivate_last_active_admin(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        // Seed a simulated active session for Head
        DB::table('sessions')->insert([
            'id' => 'test-head-session-id',
            'user_id' => $head->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'test',
            'last_activity' => now()->timestamp,
        ]);

        // Update Head account details & override PIN
        $this->actingAs($admin)
            ->put("/admin/accounts/{$head->id}", [
                'name' => 'Updated Operations Head',
                'email' => 'updated.head@school.edu.ph',
                'role' => UserRole::HEAD->value,
                'override_pin' => '654321',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $head->refresh();
        $this->assertSame('Updated Operations Head', $head->name);
        $this->assertSame('updated.head@school.edu.ph', $head->email);
        $this->assertTrue(Hash::check('654321', $head->override_pin));

        // Deactivating Head revokes their active DB sessions
        $this->actingAs($admin)
            ->patch("/admin/accounts/{$head->id}/toggle-status")
            ->assertRedirect();

        $this->assertFalse($head->fresh()->is_active);
        $this->assertSame(0, DB::table('sessions')->where('user_id', $head->id)->count());

        // Cannot demote own active Admin account
        $this->actingAs($admin)
            ->put("/admin/accounts/{$admin->id}", [
                'name' => $admin->name,
                'email' => $admin->email,
                'role' => UserRole::HEAD->value,
            ])
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertSame(UserRole::ADMIN, $admin->fresh()->role);
    }

    public function test_admin_receives_notifications_for_core_accounts_and_system_settings_events(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        $this->actingAs($admin)
            ->post('/admin/accounts', [
                'name' => 'New Head Account',
                'email' => 'newhead@school.edu.ph',
                'role' => UserRole::HEAD->value,
                'password' => 'SecurePass@2026',
                'password_confirmation' => 'SecurePass@2026',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->actingAs($admin)
            ->post('/admin/settings', [
                'school_name' => 'StockSync Academy',
                'portal_turnstile_enabled' => true,
                'portal_max_pin_attempts' => 5,
                'portal_lockout_minutes' => 15,
                'portal_pin_expiry_days' => 90,
                'recycle_bin_retention_days' => 30,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $hrefs = WorkspaceNotification::query()
            ->where('user_id', $admin->id)
            ->pluck('href')
            ->all();

        $this->assertContains('/admin/accounts', $hrefs);
        $this->assertContains('/admin/settings', $hrefs);
    }

    public function test_recycle_bin_gracefully_handles_fk_locked_records_on_single_bulk_and_expired_purge(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $category = Category::create(['name' => 'Locked Cat', 'slug' => 'locked-cat', 'is_active' => true]);

        $lockedProduct = Product::create([
            'category_id' => $category->id,
            'sku' => 'LOCKED-001',
            'name' => 'Locked Product',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        // Attach historical stock ledger entry (restrictOnDelete FK)
        StockMovement::create([
            'product_id' => $lockedProduct->id,
            'movement_type' => StockMovementType::STOCK_IN,
            'quantity_change' => 5,
            'balance_before' => 0,
            'balance_after' => 5,
            'performed_by' => $admin->id,
        ]);

        $freeProduct = Product::create([
            'category_id' => $category->id,
            'sku' => 'FREE-001',
            'name' => 'Unreferenced Product',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $lockedProduct->delete();
        $freeProduct->delete();

        // Single purge on FK-locked product returns graceful error, NOT 500
        $this->actingAs($admin)
            ->delete("/admin/recycle-bin/product/{$lockedProduct->id}")
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertNotNull(Product::withTrashed()->find($lockedProduct->id));

        // Bulk purge deletes unreferenced product and skips locked product cleanly
        $this->actingAs($admin)
            ->post('/admin/recycle-bin/bulk-purge', [
                'items' => [
                    ['type' => 'product', 'id' => $lockedProduct->id],
                    ['type' => 'product', 'id' => $freeProduct->id],
                ],
            ])
            ->assertRedirect()
            ->assertSessionHas('warning');

        $this->assertNull(Product::withTrashed()->find($freeProduct->id));
        $this->assertNotNull(Product::withTrashed()->find($lockedProduct->id));

        // Backdate locked product past retention and run expired purge without crash
        DB::table('products')
            ->where('id', $lockedProduct->id)
            ->update(['deleted_at' => now()->subDays(45)]);

        $this->actingAs($admin)
            ->post('/admin/recycle-bin/purge-expired')
            ->assertRedirect()
            ->assertSessionHas('warning');

        $this->assertNotNull(Product::withTrashed()->find($lockedProduct->id));
    }
}
