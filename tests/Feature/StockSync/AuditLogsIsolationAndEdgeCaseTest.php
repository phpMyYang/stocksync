<?php

namespace Tests\Feature\StockSync;

use App\Enums\UserRole;
use App\Jobs\ImportStudentsJob;
use App\Models\ActivityLog;
use App\Models\SchoolYear;
use App\Models\User;
use App\Services\Admin\DatabaseBackupService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Mockery;
use RuntimeException;
use Tests\TestCase;

class AuditLogsIsolationAndEdgeCaseTest extends TestCase
{
    use RefreshDatabase;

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
