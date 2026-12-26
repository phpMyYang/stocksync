<?php

namespace App\Services\Admin;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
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
            Log::error('Database backup process failed.', ['stderr' => trim($result->errorOutput())]);
            throw new RuntimeException('Database backup failed. Please check the server logs for details.');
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

    public function storeUploadedBackup(UploadedFile $file): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if ($ext !== 'sql') {
            throw new RuntimeException('Only plain .sql backup files are allowed.');
        }

        $realPath = $file->getRealPath();
        if (! is_string($realPath) || ! is_file($realPath)) {
            throw new RuntimeException('Uploaded SQL backup file could not be read.');
        }

        $this->assertSafeSqlFile($realPath);

        $filename = 'uploaded_backup_'.now()->format('Ymd_His').'_'.substr(bin2hex(random_bytes(3)), 0, 6).'.sql';
        $fullPath = $this->backupDirectory().DIRECTORY_SEPARATOR.$filename;

        if (! copy($realPath, $fullPath)) {
            throw new RuntimeException('Unable to store uploaded SQL backup file.');
        }

        $hash = hash_file('sha256', $fullPath);
        File::put($fullPath.'.sha256', $hash);

        return [
            'filename' => $filename,
            'size_kb' => round(File::size($fullPath) / 1024, 2),
            'sha256' => $hash,
        ];
    }

    public function pruneAutoBackups(int $keep = 7): int
    {
        $keep = max(1, $keep);
        $autoFiles = collect(File::files($this->backupDirectory()))
            ->filter(fn ($f) => $f->getExtension() === 'sql' && str_starts_with($f->getFilename(), 'auto_backup_'))
            ->sortByDesc(fn ($f) => $f->getMTime())
            ->values();

        $deleted = 0;
        foreach ($autoFiles->slice($keep) as $old) {
            File::delete([$old->getPathname(), $old->getPathname().'.sha256']);
            $deleted++;
        }

        return $deleted;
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

        // Validate streamed SQL file before creating pre-restore snapshot or executing client
        $this->assertSafeSqlFile($fullPath);

        // Always create an automatic pre-restore safety snapshot before overwriting live DB
        $safetySnapshot = $this->createBackup('pre_restore');

        $conn = $this->dbConfig();
        $clientBin = $this->resolveBinary(['mariadb', 'mysql']);

        $command = [$clientBin];
        if ($this->supportsSandboxFlag($clientBin)) {
            $command[] = '--sandbox';
        }
        $command = [
            ...$command,
            '--skip-ssl',
            '-h', (string) $conn['host'],
            '-P', (string) $conn['port'],
            '-u', (string) $conn['username'],
            (string) $conn['database'],
        ];

        $stream = fopen($fullPath, 'rb');
        if ($stream === false) {
            throw new RuntimeException('Unable to open backup file for streaming restore.');
        }

        try {
            $result = Process::env(['MYSQL_PWD' => (string) $conn['password']])
                ->timeout(180)
                ->input($stream)
                ->run($command);
        } finally {
            fclose($stream);
        }

        if (! $result->successful()) {
            Log::error('Database restore process failed.', ['stderr' => trim($result->errorOutput())]);
            throw new RuntimeException('Database restore failed. Please check the server logs for details.');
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
            abort(404, 'Backup file not found.');
        }

        $fullPath = $this->backupDirectory().DIRECTORY_SEPARATOR.$clean;
        if (! File::exists($fullPath)) {
            abort(404, 'Backup file not found.');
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

        Log::error('Required database client binary not found.', ['candidates' => $candidates]);
        throw new RuntimeException('Required database backup utility is not available on the server.');
    }

    /**
     * Stream-validate SQL file line-by-line so large backups never exhaust PHP memory.
     */
    private function assertSafeSqlFile(string $path): void
    {
        $handle = fopen($path, 'rb');
        if ($handle === false) {
            throw new RuntimeException('Unable to inspect SQL backup file.');
        }

        try {
            $header = fread($handle, 8);
            if ($header === false || $header === '') {
                throw new RuntimeException('Uploaded SQL backup file is empty.');
            }

            foreach (["\x7fELF", 'MZ', "PK\x03\x04", "\x89PNG", "\xFF\xD8\xFF", '%PDF'] as $sig) {
                if (str_starts_with($header, $sig)) {
                    throw new RuntimeException('Uploaded file appears to be binary and not a valid SQL dump.');
                }
            }

            rewind($handle);
            $hasContent = false;

            while (($line = fgets($handle)) !== false) {
                if (! $hasContent && trim($line) !== '') {
                    $hasContent = true;
                }

                // Reject binary NUL bytes inside SQL text
                if (str_contains($line, "\x00")) {
                    throw new RuntimeException('Uploaded file appears to be binary and not a valid SQL dump.');
                }

                // Reject client shell escapes (\!, system), file inclusion (\., source), and output redirection (\T, tee)
                if (preg_match('/(?:^|;)\s*(\\\!|\\\\\.|\\\\T\b|system\s+|source\s+|tee\s+)/i', $line) === 1) {
                    throw new RuntimeException('SQL backup contains disallowed client shell or file-include directives.');
                }

                // Reject server-side file write/read primitives
                if (preg_match('/\b(INTO\s+(OUTFILE|DUMPFILE)|LOAD_FILE\s*\(|LOAD\s+DATA\s+LOCAL)\b/i', $line) === 1) {
                    throw new RuntimeException('SQL backup contains disallowed server file access statements.');
                }
            }

            if (! $hasContent) {
                throw new RuntimeException('Uploaded SQL backup file is empty.');
            }
        } finally {
            fclose($handle);
        }
    }

    private function supportsSandboxFlag(string $clientBin): bool
    {
        $help = Process::timeout(10)->run([$clientBin, '--help']);

        return $help->successful() && str_contains($help->output(), '--sandbox');
    }
}
