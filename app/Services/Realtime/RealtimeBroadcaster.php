<?php

namespace App\Services\Realtime;

use App\Events\HeadOperationEvent;
use App\Events\StaffNotificationEvent;
use Illuminate\Support\Facades\Log;
use Throwable;

class RealtimeBroadcaster
{
    public static function notifyHead(
        string $type,
        string $title,
        string $message,
        string $severity = 'info',
        array $meta = []
    ): void {
        try {
            event(new HeadOperationEvent($type, $title, $message, $severity, $meta));
        } catch (Throwable $e) {
            Log::warning('Realtime Head broadcast skipped: '.$e->getMessage());
        }
    }

    public static function notifyStaff(
        string $userId,
        string $type,
        string $title,
        string $message,
        string $severity = 'info',
        array $meta = []
    ): void {
        try {
            event(new StaffNotificationEvent($userId, $type, $title, $message, $severity, $meta));
        } catch (Throwable $e) {
            Log::warning('Realtime Staff broadcast skipped: '.$e->getMessage());
        }
    }
}
