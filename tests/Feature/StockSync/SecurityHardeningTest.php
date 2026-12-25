<?php

namespace Tests\Feature\StockSync;

use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class SecurityHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_security_headers_include_csp_and_hsts_on_https(): void
    {
        $response = $this->get('https://localhost/login');

        $response->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('X-Frame-Options', 'SAMEORIGIN')
            ->assertHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

        $csp = (string) $response->headers->get('Content-Security-Policy');
        $this->assertStringContainsString("object-src 'none'", $csp);
        $this->assertStringContainsString("frame-ancestors 'self'", $csp);
        $this->assertStringContainsString("base-uri 'self'", $csp);
    }

    public function test_system_settings_reject_javascript_social_urls(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        $this->actingAs($admin)
            ->post('/admin/settings', [
                'school_name' => 'StockSync Academy',
                'social_facebook' => 'javascript://%0aalert(1)',
                'portal_turnstile_enabled' => false,
                'portal_max_pin_attempts' => 5,
                'portal_lockout_minutes' => 15,
                'portal_pin_expiry_days' => 90,
                'recycle_bin_retention_days' => 30,
            ])
            ->assertSessionHasErrors('social_facebook');
    }

    public function test_backup_upload_blocks_shell_escape_and_outfile_sql_payloads(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        $shellSql = UploadedFile::fake()->createWithContent('evil.sql', "\n\\! id > /tmp/pwned\nSELECT 1;\n");
        $this->actingAs($admin)
            ->post('/admin/backups/upload', ['backup_file' => $shellSql])
            ->assertRedirect()
            ->assertSessionHas('error');

        $outfileSql = UploadedFile::fake()->createWithContent('outfile.sql', "SELECT '<?php phpinfo();' INTO OUTFILE '/var/www/html/public/pwn.php';");
        $this->actingAs($admin)
            ->post('/admin/backups/upload', ['backup_file' => $outfileSql])
            ->assertRedirect()
            ->assertSessionHas('error');
    }

    public function test_password_change_and_reset_revoke_other_active_sessions(): void
    {
        $user = User::factory()->create([
            'role' => UserRole::HEAD,
            'is_active' => true,
            'password' => Hash::make('OldSecure@2026'),
        ]);

        DB::table('sessions')->insert([
            'id' => 'hijacked-session-1',
            'user_id' => $user->id,
            'ip_address' => '10.0.0.99',
            'user_agent' => 'AttackerBrowser',
            'payload' => 'a:0:{}',
            'last_activity' => now()->timestamp,
        ]);

        $this->actingAs($user)
            ->put('/settings/password', [
                'current_password' => 'OldSecure@2026',
                'password' => 'NewSecure@2026',
                'password_confirmation' => 'NewSecure@2026',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseMissing('sessions', ['id' => 'hijacked-session-1']);

        Auth::logout();

        // Password reset also wipes all active sessions
        DB::table('sessions')->insert([
            'id' => 'hijacked-session-2',
            'user_id' => $user->id,
            'ip_address' => '10.0.0.99',
            'user_agent' => 'AttackerBrowser',
            'payload' => 'a:0:{}',
            'last_activity' => now()->timestamp,
        ]);

        $token = Password::broker()->createToken($user);
        $this->post('/reset-password', [
            'token' => $token,
            'email' => $user->email,
            'password' => 'ResetSecure@2026',
            'password_confirmation' => 'ResetSecure@2026',
        ])->assertRedirect('/login');

        $this->assertDatabaseMissing('sessions', ['id' => 'hijacked-session-2']);
    }

    public function test_head_product_search_escapes_sql_like_wildcards(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $cat = Category::create(['name' => 'General', 'slug' => 'general', 'is_active' => true]);

        Product::create([
            'category_id' => $cat->id,
            'sku' => 'PEN-50',
            'barcode' => 'SSPEN50',
            'name' => '50% Discount Pen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 10,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);
        Product::create([
            'category_id' => $cat->id,
            'sku' => 'PEN-500',
            'barcode' => 'SSPEN500',
            'name' => '500ml Glue',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 20,
            'selling_price' => 30,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        // Bare "%" must be escaped and cannot act as a match-all SQL wildcard
        $this->actingAs($head)
            ->get('/head/inventory/products?search='.urlencode('%'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('head/inventory/products')
                ->has('products.data', 0)
            );

        $this->actingAs($head)
            ->get('/head/inventory/products?search=PEN-500')
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('head/inventory/products')
                ->has('products.data', 1)
                ->where('products.data.0.sku', 'PEN-500')
            );
    }

    public function test_forgot_password_returns_identical_response_for_existing_and_missing_emails(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        $missingResponse = $this->post('/forgot-password', ['email' => 'nobody@stocksync.local']);
        $existingResponse = $this->post('/forgot-password', ['email' => $user->email]);

        $missingResponse->assertRedirect(route('login'));
        $existingResponse->assertRedirect(route('login'));

        $this->assertSame(
            $missingResponse->getSession()->get('success'),
            $existingResponse->getSession()->get('success')
        );
    }
}
