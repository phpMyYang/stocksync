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
        $result = $service->purgeExpiredDetailed();
        $purged = $result['purged'];
        $skipped = $result['skipped'];

        $msg = "Purged {$purged} expired soft-deleted ".Str::plural('record', $purged).'.';
        if ($skipped > 0) {
            $msg .= " Skipped {$skipped} ".Str::plural('record', $skipped).' referenced by historical transactions.';
        }

        $this->info($msg);

        return self::SUCCESS;
    }
}
