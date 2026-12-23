<?php

namespace App\Services\Admin;

use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use RuntimeException;

class DatabaseBackupService
{
    public function backupDirectory(): string
    {
        $dir = storage_path('app/backups');
        if (! File::isDirectory($dir)) {
            File::makeDirectory($dir, 0775, true);
        }

        return $dir;
    }

    public function listBackups(): array
    {
        $files = File::files($this->backupDirectory());
        $backups = [];

        foreach ($files as $file) {
            if ($file->getExtension() !== 'sql') {
                continue;
            }

            $filename = $file->getFilename();
            $checksumFile = $file->getPathname().'.sha256';
            $storedHash = File::exists($checksumFile) ? trim(File::get($checksumFile)) : null;
            $actualHash = hash_file('sha256', $file->getPathname());

            $backups[] = [
                'filename' => $filename,
                'size_kb' => round($file->getSize() / 1024, 2),
                'created_at' => date('Y-m-d H:i:s', $file->getMTime()),
                'sha256' => $actualHash,
                'integrity_ok' => $storedHash !== null && hash_equals($storedHash, $actualHash),
            ];
        }

        usort($backups, fn ($a, $b) => strcmp($b['created_at'], $a['created_at']));

        return $backups;
    }

    public function createBackup(string $prefix = 'stocksync_backup'): array
    {
        $conn = $this->dbConfig();
        $safePrefix = preg_replace('/[^a-zA-Z0-9_-]/', '', $prefix) ?: 'stocksync_backup';
        $filename = $safePrefix.'_'.now()->format('Ymd_His').'.sql';
        $fullPath = $this->backupDirectory().DIRECTORY_SEPARATOR.$filename;
        $dumpBin = $this->resolveBinary(['mariadb-dump', 'mysqldump']);

        $result = Process::env(['MYSQL_PWD' => (string) $conn['password']])
            ->timeout(120)
            ->run([
                $dumpBin,
                '--skip-ssl',
                '--single-transaction',
                '--routines',
                '--triggers',
                '-h', (string) $conn['host'],
                '-P', (string) $conn['port'],
                '-u', (string) $conn['username'],
                (string) $conn['database'],
            ]);

        if (! $result->successful()) {
            throw new RuntimeException('Database backup failed: '.trim($result->errorOutput()));
        }

        File::put($fullPath, $result->output());
        $hash = hash_file('sha256', $fullPath);
        File::put($fullPath.'.sha256', $hash);

        return [
            'filename' => $filename,
            'size_kb' => round(File::size($fullPath) / 1024, 2),
            'sha256' => $hash,
        ];
    }

    public function restoreBackup(string $filename): string
    {
        $fullPath = $this->resolveSafePath($filename);
        $checksumFile = $fullPath.'.sha256';

        if (! File::exists($checksumFile)) {
            throw new RuntimeException('Backup checksum file is missing. Restore aborted.');
        }

        $storedHash = trim(File::get($checksumFile));
        $actualHash = hash_file('sha256', $fullPath);

        if (! hash_equals($storedHash, $actualHash)) {
            throw new RuntimeException('Backup integrity verification failed (SHA-256 mismatch).');
        }

        // Always create an automatic pre-restore safety snapshot before overwriting live DB
        $safetySnapshot = $this->createBackup('pre_restore');

        $conn = $this->dbConfig();
        $clientBin = $this->resolveBinary(['mariadb', 'mysql']);

        $result = Process::env(['MYSQL_PWD' => (string) $conn['password']])
            ->timeout(180)
            ->input(File::get($fullPath))
            ->run([
                $clientBin,
                '--skip-ssl',
                '-h', (string) $conn['host'],
                '-P', (string) $conn['port'],
                '-u', (string) $conn['username'],
                (string) $conn['database'],
            ]);

        if (! $result->successful()) {
            throw new RuntimeException('Database restore failed: '.trim($result->errorOutput()));
        }

        return $safetySnapshot['filename'];
    }

    public function deleteBackup(string $filename): void
    {
        $fullPath = $this->resolveSafePath($filename);
        File::delete([$fullPath, $fullPath.'.sha256']);
    }

    public function resolveSafePath(string $filename): string
    {
        $clean = basename($filename);
        if (! str_ends_with($clean, '.sql') || $clean !== $filename) {
            throw new RuntimeException('Invalid backup filename.');
        }

        $fullPath = $this->backupDirectory().DIRECTORY_SEPARATOR.$clean;
        if (! File::exists($fullPath)) {
            throw new RuntimeException('Backup file not found.');
        }

        return $fullPath;
    }

    private function dbConfig(): array
    {
        $default = config('database.default');

        return config("database.connections.{$default}");
    }

    private function resolveBinary(array $candidates): string
    {
        foreach ($candidates as $bin) {
            $check = Process::run(['which', $bin]);
            if ($check->successful() && trim($check->output()) !== '') {
                return trim($check->output());
            }
        }

        throw new RuntimeException('Required database client binary not found: '.implode(', ', $candidates));
    }
}
