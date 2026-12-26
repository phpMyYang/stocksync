<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\Admin\SystemHealthService;
use App\Services\AuditLogger;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(SystemHealthService $healthService): Response
    {
        return Inertia::render('admin/dashboard', [
            'health' => $healthService->collect(),
        ]);
    }

    public function toggleMaintenance(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'message' => ['nullable', 'string', 'max:300'],
            'force_logout_non_admins' => ['nullable', 'boolean'],
        ]);

        SystemSetting::updateOrCreate(
            ['key' => 'maintenance_mode_enabled'],
            [
                'value' => $validated['enabled'] ? '1' : '0',
                'group' => 'system',
                'type' => 'boolean',
                'updated_by' => $request->user()->id,
            ]
        );

        if (isset($validated['message'])) {
            SystemSetting::updateOrCreate(
                ['key' => 'maintenance_mode_message'],
                [
                    'value' => $validated['message'],
                    'group' => 'system',
                    'type' => 'string',
                    'updated_by' => $request->user()->id,
                ]
            );
        }

        $effectiveMessage = isset($validated['message']) && trim((string) $validated['message']) !== ''
            ? trim((string) $validated['message'])
            : (SystemSetting::where('key', 'maintenance_mode_message')->value('value')
                ?: 'StockSync is currently under scheduled maintenance. Please try again later.');

        RealtimeBroadcaster::broadcastMaintenanceStatus((bool) $validated['enabled'], $effectiveMessage);

        $kicked = 0;
        if ($validated['enabled'] && ! empty($validated['force_logout_non_admins'])) {
            $kicked = $this->terminateNonAdminSessions();
        }

        AuditLogger::log(
            'system_maintenance',
            $validated['enabled'] ? 'maintenance_enabled' : 'maintenance_disabled',
            ($validated['enabled'] ? 'Enabled' : 'Disabled').' system maintenance mode'
                .($kicked > 0 ? " and terminated {$kicked} non-admin ".Str::plural('session', $kicked).'.' : '.'),
            null,
            ['message' => $validated['message'] ?? null, 'kicked_sessions' => $kicked]
        );

        $flash = $validated['enabled']
            ? 'Maintenance mode is now ACTIVE (Admin bypass enabled).'
                .($kicked > 0 ? " Signed out {$kicked} non-admin ".Str::plural('session', $kicked).'.' : '')
            : 'Maintenance mode disabled. System is live.';

        return back()->with($validated['enabled'] ? 'warning' : 'success', $flash);
    }

    public function logoutNonAdminSessions(): RedirectResponse
    {
        $kicked = $this->terminateNonAdminSessions();

        AuditLogger::log(
            'system_maintenance',
            'terminated_non_admin_sessions',
            "Force signed out {$kicked} active non-admin ".Str::plural('session', $kicked).'.',
            null,
            ['kicked_sessions' => $kicked]
        );

        return back()->with('warning', "Terminated {$kicked} active non-admin ".Str::plural('session', $kicked).'.');
    }

    public function clearCache(): RedirectResponse
    {
        Artisan::call('optimize:clear');

        AuditLogger::log(
            'system_maintenance',
            'cleared_cache',
            'Cleared application, config, route, and compiled view caches.'
        );

        return back()->with('success', 'Application, config, route, and view caches cleared.');
    }

    public function clearLogs(): RedirectResponse
    {
        $logFiles = array_values(array_unique(array_filter([
            storage_path('logs/laravel.log'),
            ...(glob(storage_path('logs/laravel-*.log')) ?: []),
        ], static fn (string $path): bool => File::exists($path))));

        foreach ($logFiles as $logFile) {
            File::put($logFile, '');
        }

        AuditLogger::log(
            'system_maintenance',
            'cleared_logs',
            'Cleared '.count($logFiles).' application error log file(s).'
        );

        return back()->with('info', 'System error logs have been cleared.');
    }

    public function retryFailedJob(string $uuid): RedirectResponse
    {
        $job = DB::table('failed_jobs')->where('uuid', $uuid)->first();
        if (! $job) {
            return back()->with('error', 'Failed job record not found.');
        }

        Artisan::call('queue:retry', ['id' => [$uuid]]);

        $jobLabel = $this->resolveFailedJobLabel($job);

        AuditLogger::log(
            'system_maintenance',
            'retried_failed_job',
            "Re-queued failed job '{$jobLabel}' on queue '{$job->queue}'.",
            null,
            ['job' => $jobLabel, 'queue' => $job->queue]
        );

        return back()->with('success', 'Failed job re-queued for execution.');
    }

    public function retryAllFailedJobs(): RedirectResponse
    {
        $count = Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0;
        if ($count === 0) {
            return back()->with('info', 'No failed jobs to retry.');
        }

        Artisan::call('queue:retry', ['id' => ['all']]);

        AuditLogger::log(
            'system_maintenance',
            'retried_all_failed_jobs',
            "Re-queued all {$count} failed ".Str::plural('job', $count).'.',
            null,
            ['count' => $count]
        );

        return back()->with('success', "Re-queued {$count} failed ".Str::plural('job', $count).'.');
    }

    public function deleteFailedJob(string $uuid): RedirectResponse
    {
        $job = DB::table('failed_jobs')->where('uuid', $uuid)->first();
        if (! $job) {
            return back()->with('error', 'Failed job record not found.');
        }

        Artisan::call('queue:forget', ['id' => $uuid]);

        $jobLabel = $this->resolveFailedJobLabel($job);

        AuditLogger::log(
            'system_maintenance',
            'deleted_failed_job',
            "Deleted failed job '{$jobLabel}' from queue '{$job->queue}'.",
            null,
            ['job' => $jobLabel, 'queue' => $job->queue]
        );

        return back()->with('info', 'Failed job removed.');
    }

    public function flushFailedJobs(): RedirectResponse
    {
        $count = Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0;
        Artisan::call('queue:flush');

        AuditLogger::log(
            'system_maintenance',
            'flushed_failed_jobs',
            "Flushed {$count} failed ".Str::plural('job', $count).' from failed_jobs table.',
            null,
            ['count' => $count]
        );

        return back()->with('warning', "Flushed {$count} failed ".Str::plural('job', $count).'.');
    }

    private function resolveFailedJobLabel(object $job): string
    {
        $decoded = json_decode((string) ($job->payload ?? ''), true);
        $displayName = is_array($decoded) ? (string) ($decoded['displayName'] ?? '') : '';

        return $displayName !== '' ? class_basename($displayName) : 'Queued Job';
    }

    private function terminateNonAdminSessions(): int
    {
        if (! Schema::hasTable('sessions')) {
            return 0;
        }

        $adminIds = User::query()
            ->where('role', UserRole::ADMIN->value)
            ->pluck('id')
            ->all();

        $query = DB::table('sessions')->whereNotNull('user_id');
        if (! empty($adminIds)) {
            $query->whereNotIn('user_id', $adminIds);
        }

        $kickedUserIds = (clone $query)->distinct()->pluck('user_id')->all();
        $deleted = (int) $query->delete();

        if (! empty($kickedUserIds)) {
            RealtimeBroadcaster::forceLogoutUsers(
                $kickedUserIds,
                'Your session was signed out by a System Administrator.'
            );
        }

        return $deleted;
    }
}
