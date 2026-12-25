<?php

namespace App\Services;

use App\Services\Notifications\InventoryAndSystemNotificationHooks;
use App\Services\Notifications\OperationsNotificationHooks;
use BackedEnum;
use Illuminate\Database\Eloquent\Model;

class NotificationHooksRegistrar
{
    private static ?object $registeredDispatcher = null;

    public static function register(): void
    {
        $dispatcher = Model::getEventDispatcher();
        if ($dispatcher !== null && self::$registeredDispatcher === $dispatcher) {
            return;
        }
        self::$registeredDispatcher = $dispatcher;

        OperationsNotificationHooks::register();
        InventoryAndSystemNotificationHooks::register();
    }

    public static function enumVal(mixed $value): string
    {
        return $value instanceof BackedEnum ? (string) $value->value : (string) $value;
    }
}
