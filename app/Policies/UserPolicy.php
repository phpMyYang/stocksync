<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

class UserPolicy
{
    public function manageStaff(User $actor): bool
    {
        return $actor->role === UserRole::HEAD && $actor->is_active;
    }

    public function updateStaff(User $actor, User $target): bool
    {
        return $actor->role === UserRole::HEAD
            && $actor->is_active
            && $target->role === UserRole::STAFF;
    }

    public function manageCoreAccounts(User $actor): bool
    {
        return $actor->role === UserRole::ADMIN && $actor->is_active;
    }

    public function updateCoreAccount(User $actor, User $target): bool
    {
        return $actor->role === UserRole::ADMIN
            && $actor->is_active
            && in_array($target->role, [UserRole::ADMIN, UserRole::HEAD], true);
    }
}
