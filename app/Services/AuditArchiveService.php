<?php

namespace App\Services;

use App\Models\SystemSetting;
use App\Models\User;
use App\Support\PhDate;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class AuditArchiveService
{
    public const MIN_RETENTION_DAYS = 90;

    public const DEFAULT_RETENTION_DAYS = 365;

    public function retentionDays(): int
    {
        $configured = self::DEFAULT_RETENTION_DAYS;

        if (Schema::hasTable('system_settings')) {
            $raw = SystemSetting::query()
                ->where('key', 'audit_log_retention_days')
                ->value('value');

            if (is_numeric($raw)) {
                $configured = (int) $raw;
            }
        }

        return max(self::MIN_RETENTION_DAYS, $configured);
    }

    public function cutoffDate(?int $days = null): Carbon
    {
        $effectiveDays = max(self::MIN_RETENTION_DAYS, $days ?? $this->retentionDays());

        return now()->subDays($effectiveDays);
    }

    public function expiredCount(?int $days = null): int
    {
        if (! Schema::hasTable('activity_logs')) {
            return 0;
        }

        return DB::table('activity_logs')
            ->where('created_at', '<', $this->cutoffDate($days))
            ->count();
    }

    public function archiveDirectory(): string
    {
        return storage_path('app/audit-archives');
    }

    /**
     * @return array{
     *     retention_days: int,
     *     min_retention_days: int,
     *     cutoff_date: string,
     *     expired_count: int,
     *     archives: array<int, array<string, mixed>>
     * }
     */
    public function summary(): array
    {
        $days = $this->retentionDays();

        return [
            'retention_days' => $days,
            'min_retention_days' => self::MIN_RETENTION_DAYS,
            'cutoff_date' => $this->cutoffDate($days)->toDateString(),
            'expired_count' => $this->expiredCount($days),
            'archives' => $this->listArchives(),
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    public function listArchives(): array
    {
        $dir = $this->archiveDirectory();
        if (! is_dir($dir)) {
            return [];
        }

        $files = glob($dir.'/audit_archive_*.csv') ?: [];
        rsort($files);

        $archives = [];
        foreach ($files as $filePath) {
            if (! is_file($filePath)) {
                continue;
            }

            $filename = basename($filePath);
            $sizeBytes = (int) filesize($filePath);
            $actualHash = hash_file('sha256', $filePath) ?: '';
            $sidecarPath = $filePath.'.sha256';
            $expectedHash = is_file($sidecarPath) ? trim((string) file_get_contents($sidecarPath)) : null;

            $integrity = 'missing_checksum';
            if ($expectedHash !== null && $expectedHash !== '') {
                $integrity = hash_equals($expectedHash, $actualHash) ? 'verified' : 'tampered';
            }

            $archives[] = [
                'filename' => $filename,
                'size_bytes' => $sizeBytes,
                'size_human' => $this->formatBytes($sizeBytes),
                'created_at' => Carbon::createFromTimestamp((int) filemtime($filePath), PhDate::TIMEZONE)->toIso8601String(),
                'sha256' => $actualHash,
                'integrity' => $integrity,
            ];
        }

        return $archives;
    }

    public function resolveArchivePath(string $filename): string
    {
        if (! preg_match('/^audit_archive_[A-Za-z0-9_-]+\.csv$/', $filename)) {
            abort(404, 'Audit archive not found.');
        }

        $dir = realpath($this->archiveDirectory());
        if ($dir === false) {
            abort(404, 'Audit archive not found.');
        }

        $candidate = realpath($dir.DIRECTORY_SEPARATOR.$filename);
        if ($candidate === false || ! str_starts_with($candidate, $dir.DIRECTORY_SEPARATOR) || ! is_file($candidate)) {
            abort(404, 'Audit archive not found.');
        }

        return $candidate;
    }

    public function verifyArchiveIntegrity(string $filePath): bool
    {
        $sidecarPath = $filePath.'.sha256';
        if (! is_file($filePath) || ! is_file($sidecarPath)) {
            return false;
        }

        $expected = trim((string) file_get_contents($sidecarPath));
        $actual = hash_file('sha256', $filePath) ?: '';

        return $expected !== '' && hash_equals($expected, $actual);
    }

    /**
     * Archive expired audit logs into a SHA-256 verified CSV file before pruning them from the DB.
     *
     * @return array{archived_count: int, filename: ?string, sha256: ?string, retention_days: int, cutoff_at: string}
     */
    public function archiveAndPrune(User $actor): array
    {
        $days = $this->retentionDays();
        $cutoff = $this->cutoffDate($days);

        $hasMetadata = Schema::hasColumn('activity_logs', 'metadata');
        $hasProperties = Schema::hasColumn('activity_logs', 'properties');
        $extraCol = $hasMetadata ? 'metadata' : ($hasProperties ? 'properties' : null);

        $selectColumns = [
            'activity_logs.id',
            'activity_logs.created_at',
            'activity_logs.user_id',
            'users.name as actor_name',
            'users.email as actor_email',
            'users.role as actor_role',
            'activity_logs.module',
            'activity_logs.action',
            'activity_logs.auditable_type',
            'activity_logs.auditable_id',
            'activity_logs.description',
            'activity_logs.ip_address',
            'activity_logs.user_agent',
        ];

        if ($extraCol !== null) {
            $selectColumns[] = "activity_logs.{$extraCol} as extra_payload";
        }

        $rows = DB::table('activity_logs')
            ->leftJoin('users', 'users.id', '=', 'activity_logs.user_id')
            ->where('activity_logs.created_at', '<', $cutoff)
            ->orderBy('activity_logs.created_at')
            ->orderBy('activity_logs.id')
            ->get($selectColumns);

        if ($rows->isEmpty()) {
            return [
                'archived_count' => 0,
                'filename' => null,
                'sha256' => null,
                'retention_days' => $days,
                'cutoff_at' => $cutoff->toDateTimeString(),
            ];
        }

        $dir = $this->archiveDirectory();
        File::ensureDirectoryExists($dir);

        $filename = 'audit_archive_'.now()->format('Ymd_His').'_'.substr(bin2hex(random_bytes(3)), 0, 6).'.csv';
        $csvPath = $dir.DIRECTORY_SEPARATOR.$filename;
        $sidecarPath = $csvPath.'.sha256';

        $handle = fopen($csvPath, 'wb');
        if ($handle === false) {
            throw new RuntimeException('Unable to create audit archive CSV file on disk.');
        }

        try {
            fputcsv($handle, [
                'ID',
                'Timestamp',
                'User ID',
                'Actor Name',
                'Actor Email',
                'Actor Role',
                'Module',
                'Action',
                'Auditable Type',
                'Auditable ID',
                'Description',
                'IP Address',
                'User Agent',
                'Metadata',
            ]);

            $archivedIds = [];
            foreach ($rows as $row) {
                $archivedIds[] = $row->id;
                fputcsv($handle, [
                    $this->safeCsvCell($row->id),
                    $this->safeCsvCell(PhDate::dateTime($row->created_at, withSeconds: true)),
                    $this->safeCsvCell($row->user_id),
                    $this->safeCsvCell($row->actor_name ?: 'System'),
                    $this->safeCsvCell($row->actor_email ?: ''),
                    $this->safeCsvCell($row->actor_role ?: 'system'),
                    $this->safeCsvCell($row->module),
                    $this->safeCsvCell($row->action),
                    $this->safeCsvCell($row->auditable_type),
                    $this->safeCsvCell($row->auditable_id),
                    $this->safeCsvCell($row->description),
                    $this->safeCsvCell($row->ip_address),
                    $this->safeCsvCell($row->user_agent),
                    $this->safeCsvCell($row->extra_payload ?? ''),
                ]);
            }
        } finally {
            fclose($handle);
        }

        $sha256 = hash_file('sha256', $csvPath);
        if (! is_string($sha256) || $sha256 === '') {
            @unlink($csvPath);
            throw new RuntimeException('Failed to compute SHA-256 checksum for audit archive.');
        }

        file_put_contents($sidecarPath, $sha256.PHP_EOL, LOCK_EX);

        if (! $this->verifyArchiveIntegrity($csvPath)) {
            @unlink($csvPath);
            @unlink($sidecarPath);
            throw new RuntimeException('Audit archive SHA-256 verification failed; aborting prune.');
        }

        DB::transaction(function () use ($archivedIds): void {
            foreach (array_chunk($archivedIds, 500) as $chunk) {
                DB::table('activity_logs')->whereIn('id', $chunk)->delete();
            }
        });

        $count = count($archivedIds);

        AuditLogger::log(
            'audit_logs',
            'archived_pruned_audit_logs',
            "Archived and pruned {$count} audit log record(s) older than {$days} days into {$filename} (SHA-256: {$sha256}).",
            $actor,
            [
                'archived_count' => $count,
                'retention_days' => $days,
                'cutoff_at' => $cutoff->toDateTimeString(),
                'archive_filename' => $filename,
                'archive_sha256' => $sha256,
            ]
        );

        return [
            'archived_count' => $count,
            'filename' => $filename,
            'sha256' => $sha256,
            'retention_days' => $days,
            'cutoff_at' => $cutoff->toDateTimeString(),
        ];
    }

    private function safeCsvCell(mixed $value): string
    {
        $str = (string) ($value ?? '');
        if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str) === 1) {
            return "'".$str;
        }

        return $str;
    }

    private function formatBytes(int $bytes): string
    {
        if ($bytes < 1024) {
            return $bytes.' B';
        }
        if ($bytes < 1048576) {
            return number_format($bytes / 1024, 1).' KB';
        }

        return number_format($bytes / 1048576, 2).' MB';
    }
}
