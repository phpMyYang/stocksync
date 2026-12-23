<?php

namespace Tests\Feature\StockSync;

use App\Enums\ProductType;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Events\ForceUserLogoutEvent;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\StockMovement;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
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

        DB::table('sessions')->insert([
            'id' => 'test-head-session-id',
            'user_id' => $head->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'test',
            'last_activity' => now()->timestamp,
        ]);

        $this->actingAs($admin)
            ->put("/admin/accounts/{$head->id}", [
                'name' => 'Updated Operations Head',
                'email' => 'updated.head@school.edu.ph',
                'contact_number' => '+63 917 555 0199',
                'role' => UserRole::HEAD->value,
                'override_pin' => '654321',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $head->refresh();
        $this->assertSame('Updated Operations Head', $head->name);
        $this->assertSame('updated.head@school.edu.ph', $head->email);
        $this->assertSame('+63 917 555 0199', $head->contact_number);
        $this->assertTrue(Hash::check('654321', $head->override_pin));

        $this->actingAs($admin)
            ->patch("/admin/accounts/{$head->id}/toggle-status")
            ->assertRedirect();

        $this->assertFalse($head->fresh()->is_active);
        $this->assertSame(0, DB::table('sessions')->where('user_id', $head->id)->count());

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

        $this->actingAs($admin)
            ->delete("/admin/recycle-bin/product/{$lockedProduct->id}")
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertNotNull(Product::withTrashed()->find($lockedProduct->id));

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

        DB::table('products')
            ->where('id', $lockedProduct->id)
            ->update(['deleted_at' => now()->subDays(45)]);

        $this->actingAs($admin)
            ->post('/admin/recycle-bin/purge-expired')
            ->assertRedirect()
            ->assertSessionHas('warning');

        $this->assertNotNull(Product::withTrashed()->find($lockedProduct->id));
    }

    public function test_admin_system_utilities_and_failed_jobs_manager(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        DB::table('sessions')->insert([
            [
                'id' => 'admin-sess-keep',
                'user_id' => $admin->id,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'PHPUnit',
                'payload' => 'a',
                'last_activity' => now()->timestamp,
            ],
            [
                'id' => 'head-sess-kick',
                'user_id' => $head->id,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'PHPUnit',
                'payload' => 'b',
                'last_activity' => now()->timestamp,
            ],
        ]);

        // Standalone force logout non-admin sessions
        $this->actingAs($admin)
            ->post('/admin/maintenance/logout-sessions')
            ->assertRedirect()
            ->assertSessionHas('warning');

        $this->assertSame(1, DB::table('sessions')->where('user_id', $admin->id)->count());
        $this->assertSame(0, DB::table('sessions')->where('user_id', $head->id)->count());

        // Re-seed Head session and verify maintenance toggle with force logout kicks Head
        DB::table('sessions')->insert([
            'id' => 'head-sess-kick-2',
            'user_id' => $head->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'c',
            'last_activity' => now()->timestamp,
        ]);

        $this->actingAs($admin)
            ->post('/admin/maintenance', [
                'enabled' => true,
                'message' => 'Scheduled update',
                'force_logout_non_admins' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('warning');

        $this->assertSame(1, DB::table('sessions')->where('user_id', $admin->id)->count());
        $this->assertSame(0, DB::table('sessions')->where('user_id', $head->id)->count());

        // Clear cache & clear logs endpoints succeed
        $this->actingAs($admin)->post('/admin/system/clear-cache')->assertRedirect()->assertSessionHas('success');
        $this->actingAs($admin)->post('/admin/system/clear-logs')->assertRedirect()->assertSessionHas('info');

        // Seed 2 failed jobs and test delete + flush
        $uuid1 = (string) Str::uuid();
        $uuid2 = (string) Str::uuid();
        DB::table('failed_jobs')->insert([
            [
                'uuid' => $uuid1,
                'connection' => 'database',
                'queue' => 'default',
                'payload' => json_encode(['displayName' => 'App\\Jobs\\ImportStudentsJob']),
                'exception' => "RuntimeException: Test failure 1\n#0 test.php(1)",
                'failed_at' => now(),
            ],
            [
                'uuid' => $uuid2,
                'connection' => 'database',
                'queue' => 'default',
                'payload' => json_encode(['displayName' => 'App\\Jobs\\ImportStudentsJob']),
                'exception' => "RuntimeException: Test failure 2\n#0 test.php(2)",
                'failed_at' => now(),
            ],
        ]);

        $this->actingAs($admin)->get('/admin/dashboard')->assertOk();

        $this->actingAs($admin)
            ->delete("/admin/failed-jobs/{$uuid1}")
            ->assertRedirect()
            ->assertSessionHas('info');
        $this->assertSame(1, DB::table('failed_jobs')->count());

        $this->actingAs($admin)
            ->post('/admin/failed-jobs/flush')
            ->assertRedirect()
            ->assertSessionHas('warning');
        $this->assertSame(0, DB::table('failed_jobs')->count());
    }

    public function test_admin_can_filter_core_accounts_by_search_role_and_status(): void
    {
        $admin = User::factory()->create(['name' => 'Alpha Admin', 'role' => UserRole::ADMIN, 'is_active' => true]);
        User::factory()->create(['name' => 'Beta Head Active', 'role' => UserRole::HEAD, 'is_active' => true]);
        User::factory()->create(['name' => 'Gamma Head Inactive', 'role' => UserRole::HEAD, 'is_active' => false]);

        $this->actingAs($admin)
            ->get('/admin/accounts?search=Gamma&role=head&status=inactive')
            ->assertOk()
            ->assertSee('Gamma Head Inactive')
            ->assertDontSee('Beta Head Active');
    }

    public function test_admin_school_year_lifecycle_and_remove_logo(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        SystemSetting::create([
            'key' => 'school_logo',
            'value' => 'branding/dummy.png',
            'group' => 'branding',
            'type' => 'string',
        ]);

        $this->actingAs($admin)
            ->delete('/admin/settings/logo')
            ->assertRedirect()
            ->assertSessionHas('info');
        $this->assertSame('', (string) SystemSetting::where('key', 'school_logo')->value('value'));

        $activeSy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-03-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        $otherSy = SchoolYear::create([
            'name' => 'SY 2027-2028',
            'starts_at' => '2027-06-01',
            'ends_at' => '2028-03-31',
            'is_active' => false,
            'is_archived' => false,
        ]);

        // Edit school year
        $this->actingAs($admin)
            ->put("/admin/school-years/{$otherSy->id}", [
                'name' => 'SY 2027-2028 Updated',
                'starts_at' => '2027-06-15',
                'ends_at' => '2028-04-15',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');
        $this->assertSame('SY 2027-2028 Updated', $otherSy->fresh()->name);

        // Archive then Unarchive
        $this->actingAs($admin)->patch("/admin/school-years/{$otherSy->id}/archive")->assertRedirect();
        $this->assertTrue($otherSy->fresh()->is_archived);

        $this->actingAs($admin)->patch("/admin/school-years/{$otherSy->id}/unarchive")->assertRedirect();
        $this->assertFalse($otherSy->fresh()->is_archived);

        // Cannot soft-delete active SY, can soft-delete inactive SY
        $this->actingAs($admin)->delete("/admin/school-years/{$activeSy->id}")->assertSessionHas('error');
        $this->assertNull($activeSy->fresh()->deleted_at);

        $this->actingAs($admin)->delete("/admin/school-years/{$otherSy->id}")->assertSessionHas('warning');
        $this->assertNotNull(SchoolYear::withTrashed()->find($otherSy->id)->deleted_at);
    }

    public function test_admin_audit_logs_support_role_actor_filters_and_csv_export(): void
    {
        $admin = User::factory()->create(['name' => 'Audit Admin', 'role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['name' => 'Audit Head', 'role' => UserRole::HEAD, 'is_active' => true]);

        ActivityLog::create([
            'user_id' => $head->id,
            'module' => 'inventory',
            'action' => 'created_product',
            'description' => 'Created Notebook X',
            'properties' => ['sku' => 'NB-01'],
        ]);

        ActivityLog::create([
            'user_id' => null,
            'module' => 'system',
            'action' => 'cron_task',
            'description' => 'Automated cleanup executed',
        ]);

        $this->actingAs($admin)
            ->get('/admin/audit-logs?role=head&actor='.$head->id)
            ->assertOk()
            ->assertSee('Created Notebook X')
            ->assertDontSee('Automated cleanup executed');

        $csv = $this->actingAs($admin)->get('/admin/audit-logs/export-csv?role=head');
        $csv->assertOk();
        $content = $csv->streamedContent();
        $this->assertStringContainsString('Created Notebook X', $content);
        $this->assertStringNotContainsString('Automated cleanup executed', $content);
    }

    public function test_admin_can_upload_verified_sql_backup_and_reject_invalid_files(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        // Reject binary disguised as .sql
        $fakeBinary = UploadedFile::fake()->createWithContent('bad.sql', "PK\x03\x04binarypayload");
        $this->actingAs($admin)
            ->post('/admin/backups/upload', ['backup_file' => $fakeBinary])
            ->assertRedirect()
            ->assertSessionHas('error');

        // Accept valid .sql upload and write SHA-256 checksum
        $beforeFiles = collect(File::exists(storage_path('app/backups')) ? File::files(storage_path('app/backups')) : [])
            ->map(fn ($f) => $f->getFilename())
            ->all();

        $validSql = UploadedFile::fake()->createWithContent('offsite_dump.sql', "-- StockSync SQL Dump\nSELECT 1;\n");
        $this->actingAs($admin)
            ->post('/admin/backups/upload', ['backup_file' => $validSql])
            ->assertRedirect()
            ->assertSessionHas('success');

        $afterFiles = collect(File::files(storage_path('app/backups')))
            ->map(fn ($f) => $f->getFilename())
            ->all();
        $created = array_values(array_diff($afterFiles, $beforeFiles));
        $sqlFiles = array_values(array_filter($created, fn ($n) => str_ends_with($n, '.sql')));

        $this->assertCount(1, $sqlFiles);
        $this->assertFileExists(storage_path('app/backups/'.$sqlFiles[0].'.sha256'));

        // Clean up test upload artifact
        File::delete([
            storage_path('app/backups/'.$sqlFiles[0]),
            storage_path('app/backups/'.$sqlFiles[0].'.sha256'),
        ]);
    }

    public function test_admin_recycle_bin_search_and_inspection_filters(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);

        $trashedA = Product::create([
            'category_id' => $cat->id,
            'sku' => 'TRASH-ALPHA',
            'name' => 'Alpha Erased Item',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);
        $trashedB = Product::create([
            'category_id' => $cat->id,
            'sku' => 'TRASH-BETA',
            'name' => 'Beta Erased Item',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 5,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);
        $trashedA->delete();
        $trashedB->delete();

        $this->actingAs($admin)
            ->get('/admin/recycle-bin?type=product&search=TRASH-ALPHA')
            ->assertOk()
            ->assertSee('Alpha Erased Item')
            ->assertDontSee('Beta Erased Item');

        // Active products for inspection search + low_stock filter + Global Search deep link
        Product::create([
            'category_id' => $cat->id,
            'sku' => 'INSP-LOW-01',
            'name' => 'Inspection Low Marker',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 20,
            'stock_quantity' => 2,
            'min_stock_level' => 10,
            'is_active' => true,
        ]);
        Product::create([
            'category_id' => $cat->id,
            'sku' => 'INSP-OK-01',
            'name' => 'Inspection Healthy Pen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 20,
            'stock_quantity' => 50,
            'min_stock_level' => 10,
            'is_active' => true,
        ]);

        $this->actingAs($admin)
            ->get('/admin/inspection?tab=inventory&status=low_stock&search=INSP-LOW-01')
            ->assertOk()
            ->assertSee('Inspection Low Marker')
            ->assertDontSee('Inspection Healthy Pen');

        $searchRes = $this->actingAs($admin)->getJson('/api/search?q=INSP-LOW-01')->assertOk();
        $hrefs = collect($searchRes->json('groups'))
            ->flatMap(fn ($g) => collect($g['items'])->pluck('href'))
            ->all();
        $this->assertContains('/admin/inspection?tab=inventory&search=INSP-LOW-01', $hrefs);
    }

    public function test_core_account_create_update_and_reset_require_email_reverification_and_force_logout(): void
    {
        Notification::fake();

        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);

        // 1. Creating a core account leaves it unverified and sends verification email
        $this->actingAs($admin)
            ->post('/admin/accounts', [
                'name' => 'Verify Required Head',
                'email' => 'verify.head@school.edu.ph',
                'contact_number' => '+63 917 111 2222',
                'role' => UserRole::HEAD->value,
                'password' => 'SecurePass@2026',
                'password_confirmation' => 'SecurePass@2026',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $created = User::where('email', 'verify.head@school.edu.ph')->firstOrFail();
        $this->assertNull($created->email_verified_at);
        Notification::assertSentTo($created, VerifyEmail::class);

        // Mark verified and simulate active session
        $created->forceFill(['email_verified_at' => now()])->save();
        DB::table('sessions')->insert([
            'id' => 'head-live-session',
            'user_id' => $created->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'live',
            'last_activity' => now()->timestamp,
        ]);

        // 2. Updating the account unverifies it, kicks active sessions, and resends verification
        Notification::fake();
        $this->actingAs($admin)
            ->put("/admin/accounts/{$created->id}", [
                'name' => 'Verify Required Head Edited',
                'email' => 'verify.head@school.edu.ph',
                'contact_number' => '+63 917 333 4444',
                'role' => UserRole::HEAD->value,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertNull($created->fresh()->email_verified_at);
        $this->assertSame(0, DB::table('sessions')->where('user_id', $created->id)->count());
        Notification::assertSentTo($created->fresh(), VerifyEmail::class);

        // 3. Resetting password also unverifies, kicks active sessions, and resends verification
        $created->forceFill(['email_verified_at' => now()])->save();
        DB::table('sessions')->insert([
            'id' => 'head-live-session-2',
            'user_id' => $created->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => 'live2',
            'last_activity' => now()->timestamp,
        ]);

        Notification::fake();
        $this->actingAs($admin)
            ->put("/admin/accounts/{$created->id}/reset-password", [
                'password' => 'ResetStrong@2026',
                'password_confirmation' => 'ResetStrong@2026',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertNull($created->fresh()->email_verified_at);
        $this->assertSame(0, DB::table('sessions')->where('user_id', $created->id)->count());
        Notification::assertSentTo($created->fresh(), VerifyEmail::class);

        // 4. Editing own Admin account immediately logs Admin out to /login and sends verification
        Notification::fake();
        $this->actingAs($admin)
            ->put("/admin/accounts/{$admin->id}", [
                'name' => 'Self Edited Admin',
                'email' => $admin->email,
                'contact_number' => '+63 917 999 8888',
                'role' => UserRole::ADMIN->value,
            ])
            ->assertRedirect(route('login'))
            ->assertSessionHas('warning');

        $this->assertGuest();
        $this->assertNull($admin->fresh()->email_verified_at);
        Notification::assertSentTo($admin->fresh(), VerifyEmail::class);
    }

    public function test_realtime_force_logout_event_is_dispatched_on_account_security_actions(): void
    {
        Notification::fake();
        Event::fake([ForceUserLogoutEvent::class]);

        $admin = User::factory()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);

        $this->actingAs($admin)
            ->put("/admin/accounts/{$head->id}", [
                'name' => 'Realtime Kick Head',
                'email' => $head->email,
                'role' => UserRole::HEAD->value,
            ])
            ->assertRedirect();

        Event::assertDispatched(
            ForceUserLogoutEvent::class,
            fn (ForceUserLogoutEvent $e) => $e->userId === (string) $head->id
        );
    }

    public function test_audit_logs_archive_and_prune_enforces_password_floor_sha256_and_meta_log(): void
    {
        $admin = User::factory()->create([
            'role' => UserRole::ADMIN,
            'is_active' => true,
        ]);

        // Even if DB setting is lowered to 1 day, service enforces 90-day hard minimum floor
        SystemSetting::updateOrCreate(
            ['key' => 'audit_log_retention_days'],
            ['value' => '1', 'group' => 'security', 'type' => 'integer', 'updated_by' => $admin->id]
        );

        $oldLog = ActivityLog::create([
            'user_id' => $admin->id,
            'module' => 'core_accounts',
            'action' => 'legacy_event',
            'description' => 'Expired audit entry older than 90 days.',
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);
        DB::table('activity_logs')
            ->where('id', $oldLog->id)
            ->update(['created_at' => now()->subDays(120)]);

        $recentLog = ActivityLog::create([
            'user_id' => $admin->id,
            'module' => 'core_accounts',
            'action' => 'recent_event',
            'description' => 'Recent audit entry within 90-day floor.',
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);
        DB::table('activity_logs')
            ->where('id', $recentLog->id)
            ->update(['created_at' => now()->subDays(30)]);

        $createdFiles = [];
        try {
            // 1. Wrong password & keyword must be rejected
            $this->actingAs($admin)
                ->post('/admin/audit-logs/archive-prune', [
                    'confirmation' => 'DELETE',
                    'password' => 'wrong-password',
                ])
                ->assertSessionHasErrors(['confirmation', 'password']);

            $this->assertDatabaseHas('activity_logs', ['id' => $oldLog->id]);

            // 2. Valid confirmation + password archives expired row, keeps 30-day row, and logs meta-event
            $this->actingAs($admin)
                ->post('/admin/audit-logs/archive-prune', [
                    'confirmation' => 'ARCHIVE',
                    'password' => 'password',
                ])
                ->assertRedirect()
                ->assertSessionHas('success');

            $this->assertDatabaseMissing('activity_logs', ['id' => $oldLog->id]);
            $this->assertDatabaseHas('activity_logs', ['id' => $recentLog->id]);
            $this->assertDatabaseHas('activity_logs', [
                'module' => 'audit_logs',
                'action' => 'archived_pruned_audit_logs',
            ]);

            $archiveFiles = glob(storage_path('app/audit-archives/audit_archive_*.csv')) ?: [];
            $this->assertNotEmpty($archiveFiles);
            $latestArchive = end($archiveFiles);
            $createdFiles[] = $latestArchive;
            $createdFiles[] = $latestArchive.'.sha256';

            $this->assertFileExists($latestArchive.'.sha256');
            $this->assertStringContainsString('Expired audit entry older than 90 days.', (string) file_get_contents($latestArchive));

            // 3. Verified archive can be downloaded
            $filename = basename($latestArchive);
            $this->actingAs($admin)
                ->get("/admin/audit-logs/archives/{$filename}/download")
                ->assertOk();
        } finally {
            foreach ($createdFiles as $f) {
                if (is_file($f)) {
                    @unlink($f);
                }
            }
        }
    }
}
