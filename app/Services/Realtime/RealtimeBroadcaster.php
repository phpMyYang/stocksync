<?php

namespace App\Services\Realtime;

use App\Events\ForceUserLogoutEvent;
use App\Events\HeadOperationEvent;
use App\Events\MaintenanceStatusUpdatedEvent;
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

    public static function forceLogoutUser(
        string $userId,
        string $reason = 'Your session has ended for security reasons. Please sign in again.',
        ?string $exceptSessionHash = null
    ): void {
        try {
            event(new ForceUserLogoutEvent($userId, $reason, $exceptSessionHash));
        } catch (Throwable $e) {
            Log::warning('Realtime forced logout broadcast skipped: '.$e->getMessage());
        }
    }

    /**
     * @param  array<int, string>  $userIds
     */
    public static function forceLogoutUsers(
        array $userIds,
        string $reason = 'Your session has been signed out by an administrator.'
    ): void {
        foreach (array_unique(array_filter($userIds)) as $userId) {
            self::forceLogoutUser((string) $userId, $reason);
        }
    }

    public static function broadcastMaintenanceStatus(
        bool $enabled,
        string $message = 'StockSync is currently under scheduled maintenance. Please try again later.'
    ): void {
        try {
            event(new MaintenanceStatusUpdatedEvent(
                $enabled,
                $message,
                now('Asia/Manila')->toIso8601String()
            ));
        } catch (Throwable $e) {
            Log::warning('Realtime maintenance status broadcast skipped: '.$e->getMessage());
        }
    }
}
