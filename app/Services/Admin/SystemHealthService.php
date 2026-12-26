<?php

namespace App\Services\Admin;

use App\Models\ActivityLog;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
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
                'active_sessions' => Schema::hasTable('sessions')
                    ? DB::table('sessions')->where('last_activity', '>=', now()->subMinutes(30)->timestamp)->count()
                    : 0,
            ],
            'queues' => [
                'pending_jobs' => Schema::hasTable('jobs') ? DB::table('jobs')->count() : 0,
                'failed_jobs' => Schema::hasTable('failed_jobs') ? DB::table('failed_jobs')->count() : 0,
            ],
            'failed_job_entries' => $this->failedJobEntries(),
            'active_school_year' => SchoolYear::active(),
            'recent_audit_count' => ActivityLog::where('created_at', '>=', now()->subDay())->count(),
            'recent_errors' => $this->recentLogErrors(),
        ];
    }

    private function failedJobEntries(int $limit = 50): array
    {
        if (! Schema::hasTable('failed_jobs')) {
            return [];
        }

        return DB::table('failed_jobs')
            ->orderByDesc('failed_at')
            ->limit($limit)
            ->get(['id', 'uuid', 'queue', 'payload', 'exception', 'failed_at'])
            ->map(function ($job) {
                $payload = json_decode((string) $job->payload, true);
                $displayName = is_array($payload)
                    ? ($payload['displayName'] ?? $payload['job'] ?? 'Queued Job')
                    : 'Queued Job';
                $exceptionText = trim((string) $job->exception);
                $firstLine = strtok($exceptionText, "\n") ?: 'Job execution failed.';

                return [
                    'id' => $job->id,
                    'uuid' => $job->uuid,
                    'queue' => $job->queue,
                    'job_name' => $displayName,
                    'exception_preview' => mb_strimwidth($firstLine, 0, 220, '...'),
                    'exception_full' => mb_strimwidth($exceptionText, 0, 2500, "\n..."),
                    'failed_at' => (string) $job->failed_at,
                ];
            })
            ->all();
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
            Log::error('System health database check failed: '.$e->getMessage());

            return [
                'connected' => false,
                'name' => config('database.connections.'.config('database.default').'.database'),
                'size_mb' => 0,
                'table_count' => 0,
                'error' => app()->isLocal() && config('app.debug') ? $e->getMessage() : 'Unable to query database health metrics.',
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

    private function recentLogErrors(int $limit = 50, int $maxBytes = 262144): array
    {
        $logFile = $this->resolveLatestLogFile();
        if ($logFile === null) {
            return [];
        }

        $size = @filesize($logFile);
        if (! is_int($size) || $size <= 0) {
            return [];
        }

        $fp = @fopen($logFile, 'rb');
        if ($fp === false) {
            return [];
        }

        try {
            $offset = max(0, $size - $maxBytes);
            if ($offset > 0) {
                fseek($fp, $offset);
            }

            $chunk = fread($fp, min($size, $maxBytes));
        } finally {
            fclose($fp);
        }

        if (! is_string($chunk) || $chunk === '') {
            return [];
        }

        $lines = preg_split('/\r\n|\r|\n/', $chunk) ?: [];
        if ($offset > 0 && count($lines) > 1) {
            // Drop potentially truncated first line when seeking mid-file
            array_shift($lines);
        }

        $errors = [];
        foreach (array_reverse($lines) as $line) {
            if ($line === '') {
                continue;
            }
            if (str_contains($line, '.ERROR:') || str_contains($line, '.CRITICAL:')) {
                $errors[] = mb_strimwidth($line, 0, 220, '...');
                if (count($errors) >= $limit) {
                    break;
                }
            }
        }

        return $errors;
    }

    private function resolveLatestLogFile(): ?string
    {
        $daily = glob(storage_path('logs/laravel-*.log')) ?: [];
        if ($daily !== []) {
            usort($daily, static fn (string $a, string $b): int => (int) @filemtime($b) <=> (int) @filemtime($a));

            return $daily[0];
        }

        $single = storage_path('logs/laravel.log');

        return File::exists($single) ? $single : null;
    }
}
