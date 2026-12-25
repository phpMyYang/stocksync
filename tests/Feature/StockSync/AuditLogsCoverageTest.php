<?php

namespace Tests\Feature\StockSync;

use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Actions\Requisition\ReleaseRequisitionAction;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Jobs\ImportStudentsJob;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Department;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\User;
use App\Services\Admin\DatabaseBackupService;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class AuditLogsCoverageTest extends TestCase
{
    use RefreshDatabase;

    public function test_auth_and_profile_lifecycle_logs_all_security_events_across_roles(): void
    {
        Notification::fake();

        $staff = User::factory()->create([
            'role' => UserRole::STAFF,
            'is_active' => true,
        ]);

        // 1. Failed login -> login_failed
        $this->post('/login', [
            'email' => $staff->email,
            'password' => 'wrong-password',
        ])->assertSessionHasErrors('email');

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'auth',
            'action' => 'login_failed',
        ]);

        // 2. Successful login -> login
        $this->post('/login', [
            'email' => $staff->email,
            'password' => 'password',
        ])->assertRedirect(route('staff.dashboard'));

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'auth',
            'action' => 'login',
        ]);

        // 3. Profile update & self password change -> profile module
        $this->actingAs($staff)
            ->post('/settings/profile', [
                'name' => 'Staff Updated Name',
                'email' => $staff->email,
                'contact_number' => '+63 917 888 9999',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'profile',
            'action' => 'updated_profile',
        ]);

        $this->actingAs($staff)
            ->put('/settings/password', [
                'current_password' => 'password',
                'password' => 'StrongPass@2026',
                'password_confirmation' => 'StrongPass@2026',
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'profile',
            'action' => 'changed_password',
        ]);

        // 4. Logout -> logout
        $this->actingAs($staff)->post('/logout')->assertRedirect(route('login'));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'auth',
            'action' => 'logout',
        ]);

        // 5. Blocked inactive login -> login_blocked_inactive
        $inactive = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => false]);
        $this->post('/login', ['email' => $inactive->email, 'password' => 'password'])
            ->assertRedirect(route('login'));

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $inactive->id,
            'module' => 'auth',
            'action' => 'login_blocked_inactive',
        ]);

        // 6. Unverified redirect -> resend -> verify email
        $unverified = User::factory()->unverified()->create(['role' => UserRole::ADMIN, 'is_active' => true]);
        $this->post('/login', ['email' => $unverified->email, 'password' => 'password'])
            ->assertRedirect(route('verification.notice'));

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $unverified->id,
            'module' => 'auth',
            'action' => 'login_unverified_redirect',
        ]);

        $this->actingAs($unverified)->post('/email/verification-notification')->assertRedirect(route('login'));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $unverified->id,
            'module' => 'auth',
            'action' => 'verification_resent',
        ]);

        $verifyUrl = null;
        Notification::assertSentTo($unverified, VerifyEmail::class, function (VerifyEmail $n) use ($unverified, &$verifyUrl) {
            $verifyUrl = $n->toMail($unverified)->actionUrl;

            return true;
        });
        $this->get($verifyUrl)->assertRedirect(route('login'));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $unverified->id,
            'module' => 'auth',
            'action' => 'email_verified',
        ]);

        // 7. Forgot password + reset password
        $this->post('/forgot-password', ['email' => $staff->email])->assertRedirect(route('login'));
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'auth',
            'action' => 'password_reset_requested',
        ]);

        Notification::assertSentTo($staff, ResetPassword::class, function ($n) use ($staff) {
            $this->post('/reset-password', [
                'token' => $n->token,
                'email' => $staff->email,
                'password' => 'ResetStrong@2026',
                'password_confirmation' => 'ResetStrong@2026',
            ])->assertRedirect(route('login'));

            return true;
        });

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'auth',
            'action' => 'password_reset_completed',
        ]);
    }

    public function test_security_pin_failures_lockouts_void_mode_scheduled_purge_and_csv_queue_are_logged(): void
    {
        Queue::fake();

        $sy = SchoolYear::create([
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
        $staff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => true]);
        $cat = Category::create(['name' => 'Supplies', 'slug' => 'supplies', 'is_active' => true]);

        $saleProd = Product::create([
            'category_id' => $cat->id,
            'sku' => 'POS-SEC-01',
            'name' => 'Security Test Pen',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 5,
            'selling_price' => 10,
            'stock_quantity' => 20,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        $officeProd = Product::create([
            'category_id' => $cat->id,
            'sku' => 'OFF-SEC-01',
            'name' => 'Office Paper',
            'product_type' => ProductType::OFFICE_SUPPLY,
            'unit_of_measure' => 'ream',
            'cost_price' => 100,
            'selling_price' => 0,
            'stock_quantity' => 10,
            'min_stock_level' => 2,
            'is_active' => true,
        ]);

        // 1. Department PIN fail + lockout during ReleaseRequisitionAction persists outside DB transaction
        $dept = Department::create([
            'name' => 'Library',
            'code' => 'LIB',
            'access_pin_hash' => Hash::make('111222'),
            'pin_expires_at' => now()->addDays(90),
            'failed_pin_attempts' => 3,
            'is_active' => true,
        ]);

        $req = Requisition::create([
            'reference_number' => 'REQ-SEC-001',
            'department_id' => $dept->id,
            'school_year_id' => $sy->id,
            'requester_name' => 'Ms. Librarian',
            'status' => RequisitionStatus::READY_FOR_PICKUP,
        ]);
        RequisitionItem::create([
            'requisition_id' => $req->id,
            'product_id' => $officeProd->id,
            'requested_qty' => 1,
            'approved_qty' => 1,
        ]);

        $releaseAction = app(ReleaseRequisitionAction::class);
        foreach ([1, 2] as $attempt) {
            try {
                $releaseAction->execute($req->id, [
                    'received_by_name' => 'Ms. Librarian',
                    'verification_method' => 'pin',
                    'access_pin' => '000000',
                ], $staff);
                $this->fail('Expected invalid Department PIN exception.');
            } catch (ValidationException) {
                // expected
            }
        }

        $this->assertDatabaseHas('activity_logs', [
            'module' => 'departments',
            'action' => 'pin_failed',
            'auditable_id' => $dept->id,
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'module' => 'departments',
            'action' => 'pin_locked',
            'auditable_id' => $dept->id,
        ]);

        // 2. POS Override PIN fail + lockout + successful override void mode property
        app(OpenPosShiftAction::class)->execute(500, $staff);
        $sale = app(ProcessPosSaleAction::class)->execute([
            'customer_name' => 'Buyer',
            'amount_tendered' => 20,
            'items' => [['product_id' => $saleProd->id, 'quantity' => 1]],
        ], $staff);

        $voidAction = app(VoidPosSaleAction::class);
        for ($i = 0; $i < 6; $i++) {
            try {
                $voidAction->executeWithOverridePin($sale->id, $head->id, '000000', 'Bad PIN test', $staff);
                $this->fail('Expected override PIN failure.');
            } catch (ValidationException) {
                // expected
            }
        }

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'pos',
            'action' => 'override_pin_failed',
        ]);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $staff->id,
            'module' => 'pos',
            'action' => 'override_pin_locked',
        ]);

        $voidAction->performVoid($sale->id, 'Verified override', $staff, $head);
        $voidLog = ActivityLog::query()->where('module', 'pos')->where('action', 'sale_voided')->latest()->firstOrFail();
        $this->assertSame('override_pin', $voidLog->properties['mode'] ?? null);

        // 3. Scheduled recycle bin purge command logs scheduled_purge_expired
        $trashProd = Product::create([
            'category_id' => $cat->id,
            'sku' => 'TRASH-PURGE-01',
            'name' => 'Expired Trash Item',
            'product_type' => ProductType::SCHOOL_SUPPLY_SALE,
            'unit_of_measure' => 'pcs',
            'cost_price' => 10,
            'selling_price' => 15,
            'stock_quantity' => 1,
            'min_stock_level' => 1,
            'is_active' => true,
        ]);
        $trashProd->delete();
        DB::table('products')->where('id', $trashProd->id)->update(['deleted_at' => now()->subDays(45)]);

        Artisan::call('stocksync:purge-recycle-bin');
        $this->assertDatabaseHas('activity_logs', [
            'module' => 'recycle_bin',
            'action' => 'scheduled_purge_expired',
        ]);

        // 4. Student CSV import queues job and logs csv_import_queued (cleaning up test artifacts)
        $reportDir = storage_path('app/imports/reports');
        $beforeStatuses = File::isDirectory($reportDir)
            ? collect(File::files($reportDir))->map(fn ($f) => $f->getFilename())->all()
            : [];
        $dispatchedBatchId = null;

        try {
            $csv = UploadedFile::fake()->createWithContent(
                'roster.csv',
                "student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section\n2026-8801,136472188801,Test,,Student,,Grade 11,STEM,A\n"
            );
            $this->actingAs($head)
                ->post('/head/students/import', ['csv_file' => $csv, 'school_year_id' => $sy->id])
                ->assertRedirect()
                ->assertSessionHas('info');

            Queue::assertPushed(ImportStudentsJob::class, function (ImportStudentsJob $job) use (&$dispatchedBatchId) {
                $dispatchedBatchId = $job->batchId;

                return true;
            });

            $this->assertDatabaseHas('activity_logs', [
                'user_id' => $head->id,
                'module' => 'students',
                'action' => 'csv_import_queued',
            ]);
        } finally {
            if ($dispatchedBatchId) {
                Storage::disk('local')->delete("imports/students_{$dispatchedBatchId}.csv");
                $statusFile = $reportDir.DIRECTORY_SEPARATOR."status_{$dispatchedBatchId}.json";
                if (File::exists($statusFile)) {
                    File::delete($statusFile);
                }
            } elseif (File::isDirectory($reportDir)) {
                foreach (File::files($reportDir) as $f) {
                    if (! in_array($f->getFilename(), $beforeStatuses, true)) {
                        File::delete($f->getPathname());
                    }
                }
            }
        }
    }

    public function test_head_activity_logs_page_and_csv_enforce_strict_role_isolation(): void
    {
        $admin = User::factory()->create(['name' => 'System Admin', 'role' => UserRole::ADMIN, 'is_active' => true]);
        $head = User::factory()->create(['name' => 'Ops Head', 'role' => UserRole::HEAD, 'is_active' => true]);
        $staff = User::factory()->create(['name' => 'Counter Staff', 'role' => UserRole::STAFF, 'is_active' => true]);

        ActivityLog::create([
            'user_id' => $admin->id,
            'module' => 'core_accounts',
            'action' => 'created_account',
            'description' => 'SECRET_ADMIN_CORE_LOG',
        ]);
        ActivityLog::create([
            'user_id' => $admin->id,
            'module' => 'auth',
            'action' => 'login',
            'description' => 'SECRET_ADMIN_AUTH_LOG',
        ]);
        ActivityLog::create([
            'user_id' => null,
            'module' => 'database_backup',
            'action' => 'scheduled_auto_backup',
            'description' => 'SECRET_SYSTEM_BACKUP_LOG',
        ]);
        ActivityLog::create([
            'user_id' => $head->id,
            'module' => 'inventory',
            'action' => 'created_product',
            'description' => 'VISIBLE_HEAD_INVENTORY_LOG',
        ]);
        ActivityLog::create([
            'user_id' => $staff->id,
            'module' => 'pos',
            'action' => 'sale_completed',
            'description' => 'VISIBLE_STAFF_POS_LOG',
        ]);
        ActivityLog::create([
            'user_id' => null,
            'module' => 'requisitions',
            'action' => 'portal_submitted',
            'description' => 'VISIBLE_PORTAL_REQ_LOG',
        ]);

        // Only Head can access /head/activity-logs
        $this->actingAs($staff)->get('/head/activity-logs')->assertForbidden();
        $this->actingAs($admin)->get('/head/activity-logs')->assertForbidden();

        // Head sees Head, Staff, and Portal logs — NEVER Admin or System Maintenance logs
        $this->actingAs($head)
            ->get('/head/activity-logs')
            ->assertOk()
            ->assertSee('VISIBLE_HEAD_INVENTORY_LOG')
            ->assertSee('VISIBLE_STAFF_POS_LOG')
            ->assertSee('VISIBLE_PORTAL_REQ_LOG')
            ->assertDontSee('SECRET_ADMIN_CORE_LOG')
            ->assertDontSee('SECRET_ADMIN_AUTH_LOG')
            ->assertDontSee('SECRET_SYSTEM_BACKUP_LOG');

        // Attempting to bypass with ?role=admin or ?actor=<admin_id> returns zero admin rows
        $this->actingAs($head)
            ->get('/head/activity-logs?role=admin')
            ->assertOk()
            ->assertDontSee('SECRET_ADMIN_CORE_LOG')
            ->assertDontSee('SECRET_ADMIN_AUTH_LOG');

        $this->actingAs($head)
            ->get('/head/activity-logs?actor='.$admin->id)
            ->assertOk()
            ->assertDontSee('SECRET_ADMIN_CORE_LOG')
            ->assertDontSee('SECRET_ADMIN_AUTH_LOG');

        // CSV Export also respects isolation & logs export action
        $csv = $this->actingAs($head)->get('/head/activity-logs/export-csv?role=staff');
        $csv->assertOk();
        $content = $csv->streamedContent();
        $this->assertStringContainsString('VISIBLE_STAFF_POS_LOG', $content);
        $this->assertStringNotContainsString('SECRET_ADMIN_CORE_LOG', $content);
        $this->assertStringNotContainsString('VISIBLE_HEAD_INVENTORY_LOG', $content);

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $head->id,
            'module' => 'reports',
            'action' => 'exported_activity_logs_csv',
        ]);
    }

    public function test_failure_and_mid_session_edge_case_logs_are_recorded(): void
    {
        $head = User::factory()->create(['role' => UserRole::HEAD, 'is_active' => true]);
        $sy = SchoolYear::create([
            'name' => 'SY 2026-2027',
            'starts_at' => '2026-06-01',
            'ends_at' => '2027-05-31',
            'is_active' => true,
            'is_archived' => false,
        ]);

        // 1. Failed student CSV import (missing required columns) logs csv_import_failed
        $batchId = 'test_fail_'.now()->format('His');
        $csvPath = "imports/students_{$batchId}.csv";
        Storage::disk('local')->put($csvPath, "bad_col_a,bad_col_b\n1,2\n");

        try {
            (new ImportStudentsJob($batchId, $csvPath, $sy->id, $head->id))->handle();
        } finally {
            $statusPath = storage_path("app/imports/reports/status_{$batchId}.json");
            if (File::exists($statusPath)) {
                File::delete($statusPath);
            }
        }

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $head->id,
            'module' => 'students',
            'action' => 'csv_import_failed',
        ]);

        // 2. Failed scheduled auto-backup logs scheduled_auto_backup_failed
        $mockBackup = Mockery::mock(DatabaseBackupService::class);
        $mockBackup->shouldReceive('createBackup')
            ->once()
            ->with('auto_backup')
            ->andThrow(new RuntimeException('Simulated mysqldump lock timeout'));
        $this->app->instance(DatabaseBackupService::class, $mockBackup);

        $exitCode = Artisan::call('stocksync:auto-backup');
        $this->assertSame(1, $exitCode);
        $this->assertDatabaseHas('activity_logs', [
            'module' => 'database_backup',
            'action' => 'scheduled_auto_backup_failed',
        ]);

        // 3. Mid-session kick on inactive user logs session_revoked_inactive
        $inactiveStaff = User::factory()->create(['role' => UserRole::STAFF, 'is_active' => false]);
        $this->actingAs($inactiveStaff)
            ->get('/notifications')
            ->assertRedirect(route('login'));

        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $inactiveStaff->id,
            'module' => 'auth',
            'action' => 'session_revoked_inactive',
        ]);
    }
}
