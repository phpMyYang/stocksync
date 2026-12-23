<?php

namespace App\Console\Commands;

use App\Services\Admin\RecycleBinService;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class PurgeRecycleBinCommand extends Command
{
    protected $signature = 'stocksync:purge-recycle-bin';

    protected $description = 'Permanently purge soft-deleted records past the configured retention period.';

    public function handle(RecycleBinService $service): int
    {
        $count = $service->purgeExpired();
        $this->info("Purged {$count} expired soft-deleted ".Str::plural('record', $count).'.');

        return self::SUCCESS;
    }
}
