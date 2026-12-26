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
        public readonly string $reason = 'Your session has ended for security reasons. Please sign in again.',
        public readonly ?string $exceptSessionHash = null
    ) {}

    public static function sessionHash(?string $sessionId): ?string
    {
        if (! is_string($sessionId) || $sessionId === '') {
            return null;
        }

        return hash_hmac('sha256', $sessionId, (string) config('app.key'));
    }

    public function broadcastOn(): array
    {
        return [new PrivateChannel("user.session.{$this->userId}")];
    }

    public function broadcastAs(): string
    {
        return 'session.revoked';
    }
}
