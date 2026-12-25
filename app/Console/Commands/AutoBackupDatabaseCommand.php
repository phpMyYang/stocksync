<?php

namespace App\Console\Commands;

use App\Services\Admin\DatabaseBackupService;
use App\Services\AuditLogger;
use Illuminate\Console\Command;
use Illuminate\Support\Str;
use Throwable;

class AutoBackupDatabaseCommand extends Command
{
    protected $signature = 'stocksync:auto-backup {--keep=7 : Number of recent auto-backups to retain}';

    protected $description = 'Generate a scheduled SHA-256 verified MariaDB backup and prune old auto-backups.';

    public function handle(DatabaseBackupService $service): int
    {
        $keep = max(1, (int) $this->option('keep'));

        try {
            $meta = $service->createBackup('auto_backup');
            $pruned = $service->pruneAutoBackups($keep);

            AuditLogger::log(
                'database_backup',
                'scheduled_auto_backup',
                "Scheduled auto-backup created: {$meta['filename']} ({$meta['size_kb']} KB)"
                    .($pruned > 0 ? "; pruned {$pruned} older auto-".Str::plural('backup', $pruned).'.' : '.'),
                null,
                [...$meta, 'pruned' => $pruned, 'keep' => $keep]
            );

            $this->info("Created {$meta['filename']} ({$meta['size_kb']} KB). Pruned {$pruned} old auto-".Str::plural('backup', $pruned).'.');

            return self::SUCCESS;
        } catch (Throwable $e) {
            try {
                AuditLogger::log(
                    'database_backup',
                    'scheduled_auto_backup_failed',
                    'Scheduled auto-backup failed: '.Str::limit($e->getMessage(), 200),
                    null,
                    ['keep' => $keep, 'error' => Str::limit($e->getMessage(), 500)]
                );
            } catch (Throwable) {
                // Ignore audit logging failure if DB connection itself is unavailable
            }

            $this->error($e->getMessage());

            return self::FAILURE;
        }
    }
}
