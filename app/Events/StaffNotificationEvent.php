<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class StaffNotificationEvent implements ShouldBroadcastNow
{
    use Dispatchable;
    use InteractsWithSockets;
    use SerializesModels;

    public function __construct(
        public readonly string $userId,
        public readonly string $type,
        public readonly string $title,
        public readonly string $message,
        public readonly string $severity = 'info',
        public readonly array $meta = []
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel("staff.user.{$this->userId}")];
    }

    public function broadcastAs(): string
    {
        return 'staff.alert';
    }
}
