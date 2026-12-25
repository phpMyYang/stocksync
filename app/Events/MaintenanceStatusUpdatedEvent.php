<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class MaintenanceStatusUpdatedEvent implements ShouldBroadcastNow
{
    use Dispatchable;
    use InteractsWithSockets;
    use SerializesModels;

    public function __construct(
        public readonly bool $enabled,
        public readonly string $message,
        public readonly string $updatedAt
    ) {}

    public function broadcastOn(): array
    {
        return [new Channel('system.status')];
    }

    public function broadcastAs(): string
    {
        return 'maintenance.updated';
    }
}
