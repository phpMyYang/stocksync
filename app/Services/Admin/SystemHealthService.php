<?php

namespace App\Services\Admin;

use App\Models\ActivityLog;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Throwable;

class SystemHealthService
{
    public function collect(): array
    {
        return [
            'environment' => [
                'app_env' => app()->environment(),
                'laravel_version' => app()->version(),
                'php_version' => PHP_VERSION,
                'database_driver' => config('database.default'),
                'broadcast_driver' => config('broadcasting.default'),
                'queue_driver' => config('queue.default'),
                'maintenance_mode' => SystemSetting::where('key', 'maintenance_mode_enabled')->value('value') === '1',
                'maintenance_message' => SystemSetting::where('key', 'maintenance_mode_message')->value('value')
                    ?? 'StockSync is currently undergoing scheduled maintenance. Please check back shortly.',
            ],
            'database' => $this->databaseStats(),
            'storage' => $this->storageStats(),
            'users' => [
                'total' => User::count(),
                'active' => User::where('is_active', true)->count(),
                'inactive' => User::where('is_active', false)->count(),
                'active_sessions' => DB::table('sessions')->where('last_activity', '>=', now()->subMinutes(30)->timestamp)->count(),
            ],
            'queues' => [
                'pending_jobs' => DB::table('jobs')->count(),
                'failed_jobs' => DB::table('failed_jobs')->count(),
            ],
            'active_school_year' => SchoolYear::where('is_active', true)->first(['id', 'name', 'starts_at', 'ends_at']),
            'recent_audit_count' => ActivityLog::where('created_at', '>=', now()->subDay())->count(),
            'recent_errors' => $this->recentLogErrors(),
        ];
    }

    private function databaseStats(): array
    {
        try {
            $dbName = config('database.connections.'.config('database.default').'.database');
            $row = DB::selectOne(
                'SELECT ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_mb, COUNT(*) AS table_count FROM information_schema.tables WHERE table_schema = ?',
                [$dbName]
            );

            return [
                'connected' => true,
                'name' => $dbName,
                'size_mb' => (float) ($row->size_mb ?? 0),
                'table_count' => (int) ($row->table_count ?? 0),
            ];
        } catch (Throwable $e) {
            return [
                'connected' => false,
                'name' => config('database.connections.'.config('database.default').'.database'),
                'size_mb' => 0,
                'table_count' => 0,
                'error' => $e->getMessage(),
            ];
        }
    }

    private function storageStats(): array
    {
        $path = storage_path();
        $total = @disk_total_space($path) ?: 0;
        $free = @disk_free_space($path) ?: 0;
        $used = max(0, $total - $free);

        return [
            'total_gb' => round($total / 1024 / 1024 / 1024, 2),
            'used_gb' => round($used / 1024 / 1024 / 1024, 2),
            'free_gb' => round($free / 1024 / 1024 / 1024, 2),
            'used_percent' => $total > 0 ? round(($used / $total) * 100, 1) : 0,
        ];
    }

    private function recentLogErrors(int $limit = 8): array
    {
        $logFile = storage_path('logs/laravel.log');
        if (! File::exists($logFile)) {
            return [];
        }

        $lines = array_slice(file($logFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [], -150);
        $errors = [];

        foreach (array_reverse($lines) as $line) {
            if (str_contains($line, '.ERROR:') || str_contains($line, '.CRITICAL:')) {
                $errors[] = mb_strimwidth($line, 0, 220, '...');
                if (count($errors) >= $limit) {
                    break;
                }
            }
        }

        return $errors;
    }
}
