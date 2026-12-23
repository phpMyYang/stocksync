<?php

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('head.operations', function (User $user): bool {
    return $user->is_active && $user->role === UserRole::HEAD;
});

Broadcast::channel('staff.user.{userId}', function (User $user, string $userId): bool {
    return $user->is_active
        && $user->role === UserRole::STAFF
        && (string) $user->id === (string) $userId;
});

Broadcast::channel('user.session.{userId}', function (User $user, string $userId): bool {
    return $user->is_active && (string) $user->id === (string) $userId;
});
