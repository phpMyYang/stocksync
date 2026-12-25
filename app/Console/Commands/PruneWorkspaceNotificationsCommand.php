<?php

namespace App\Console\Commands;

use App\Models\WorkspaceNotification;
use App\Services\AuditLogger;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class PruneWorkspaceNotificationsCommand extends Command
{
    protected $signature = 'stocksync:prune-notifications
        {--days=90 : Delete read notifications older than this many days}
        {--unread-days=180 : Delete unread notifications older than this many days}';

    protected $description = 'Prune old workspace notifications in chunks to prevent unbounded table growth.';

    public function handle(): int
    {
        $readDays = max(7, (int) $this->option('days'));
        $unreadDays = max(30, (int) $this->option('unread-days'));

        $readCutoff = now()->subDays($readDays);
        $unreadCutoff = now()->subDays($unreadDays);

        $deletedRead = $this->deleteInChunks(
            WorkspaceNotification::query()
                ->whereNotNull('read_at')
                ->where('created_at', '<', $readCutoff)
        );

        $deletedUnread = $this->deleteInChunks(
            WorkspaceNotification::query()
                ->whereNull('read_at')
                ->where('created_at', '<', $unreadCutoff)
        );

        $total = $deletedRead + $deletedUnread;
        $msg = "Pruned {$total} old workspace ".Str::plural('notification', $total)
            ." ({$deletedRead} read >{$readDays}d, {$deletedUnread} unread >{$unreadDays}d).";

        if ($total > 0) {
            AuditLogger::log(
                'system',
                'scheduled_prune_notifications',
                $msg,
                null,
                [
                    'deleted_read' => $deletedRead,
                    'deleted_unread' => $deletedUnread,
                    'read_days' => $readDays,
                    'unread_days' => $unreadDays,
                ]
            );
        }

        $this->info($msg);

        return self::SUCCESS;
    }

    private function deleteInChunks($query, int $batchSize = 1000): int
    {
        $deleted = 0;

        while (true) {
            $ids = (clone $query)->limit($batchSize)->pluck('id')->all();
            if (empty($ids)) {
                break;
            }

            $deleted += WorkspaceNotification::query()->whereIn('id', $ids)->delete();
        }

        return $deleted;
    }
}
