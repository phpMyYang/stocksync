<?php

namespace App\Events;

use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ForceUserLogoutEvent implements ShouldBroadcastNow
{
    use Dispatchable;
    use InteractsWithSockets;
    use SerializesModels;

    public function __construct(
        public readonly string $userId,
        public readonly string $reason = 'Your session has ended for security reasons. Please sign in again.'
    ) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel("user.session.{$this->userId}")];
    }

    public function broadcastAs(): string
    {
        return 'session.revoked';
    }
}
