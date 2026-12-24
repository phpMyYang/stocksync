<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\User;
use App\Models\WorkspaceNotification;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Throwable;

class NotificationCenterService
{
    public static function registerModelHooks(): void
    {
        NotificationHooksRegistrar::register();
    }

    public static function notifyRole(UserRole $role, array $payload): void
    {
        try {
            if (! Schema::hasTable('workspace_notifications')) {
                return;
            }
            $userIds = User::query()
                ->where('role', $role)
                ->where('is_active', true)
                ->pluck('id')
                ->all();

            self::notifyUsers($userIds, $payload);
        } catch (Throwable) {
            // Never interrupt core transactions if notification table is unavailable
        }
    }

    /**
     * @return array<int, string>
     */
    public static function staffIdsWithPermission(string $permissionColumn): array
    {
        try {
            return User::query()
                ->where('role', UserRole::STAFF)
                ->where('is_active', true)
                ->whereHas('staffPermissions', fn ($q) => $q->where($permissionColumn, true))
                ->pluck('id')
                ->map(fn ($id) => (string) $id)
                ->all();
        } catch (Throwable) {
            return [];
        }
    }

    /**
     * @return array<int, string>
     */
    public static function notifyStaffWithPermission(string $permissionColumn, array $payload): array
    {
        try {
            if (! Schema::hasTable('workspace_notifications')) {
                return [];
            }
            $userIds = self::staffIdsWithPermission($permissionColumn);
            self::notifyUsers($userIds, $payload);

            return $userIds;
        } catch (Throwable) {
            // Never interrupt core transactions
            return [];
        }
    }

    public static function notifyUsers(array $userIds, array $payload): void
    {
        try {
            if (empty($userIds) || ! Schema::hasTable('workspace_notifications')) {
                return;
            }
            $now = now();
            $rows = [];
            foreach (array_unique($userIds) as $uid) {
                $rows[] = [
                    'id' => (string) Str::uuid(),
                    'user_id' => $uid,
                    'category' => $payload['category'] ?? 'system',
                    'tone' => $payload['tone'] ?? 'emerald',
                    'icon' => $payload['icon'] ?? 'bell',
                    'title_key' => $payload['title_key'],
                    'title_params' => json_encode($payload['title_params'] ?? []),
                    'body_key' => $payload['body_key'],
                    'body_params' => json_encode($payload['body_params'] ?? []),
                    'href' => $payload['href'] ?? null,
                    'read_at' => null,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];
            }
            WorkspaceNotification::query()->insert($rows);
        } catch (Throwable) {
            // Never interrupt core transactions
        }
    }

    public function feedFor(User $user, int $limit = 10): array
    {
        if (! Schema::hasTable('workspace_notifications')) {
            return [
                'unread_count' => 0,
                'total_count' => 0,
                'items' => [],
                'synced_at' => now()->toIso8601String(),
            ];
        }

        $baseQuery = WorkspaceNotification::query()->where('user_id', $user->id);
        $totalCount = (clone $baseQuery)->count();
        $unreadCount = (clone $baseQuery)->whereNull('read_at')->count();

        $latest = (clone $baseQuery)
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return [
            'unread_count' => $unreadCount,
            'total_count' => $totalCount,
            'items' => $latest->map(fn (WorkspaceNotification $n) => $this->serialize($n))->all(),
            'synced_at' => now()->toIso8601String(),
        ];
    }

    public function paginatedFor(User $user, array $filters = [], int $perPage = 15): LengthAwarePaginator
    {
        $status = $filters['status'] ?? 'all';
        $category = $filters['category'] ?? '';
        $search = trim((string) ($filters['search'] ?? ''));

        return WorkspaceNotification::query()
            ->where('user_id', $user->id)
            ->when($status === 'unread', fn ($q) => $q->whereNull('read_at'))
            ->when($status === 'read', fn ($q) => $q->whereNotNull('read_at'))
            ->when($category !== '', fn ($q) => $q->where('category', $category))
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.addcslashes($search, '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('title_key', 'like', $like)
                        ->orWhere('title_params', 'like', $like)
                        ->orWhere('body_params', 'like', $like)
                        ->orWhere('category', 'like', $like);
                });
            })
            ->orderByDesc('created_at')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (WorkspaceNotification $n) => $this->serialize($n));
    }

    public function statsFor(User $user): array
    {
        $base = WorkspaceNotification::query()->where('user_id', $user->id);
        $total = (clone $base)->count();
        $unread = (clone $base)->whereNull('read_at')->count();

        return [
            'total' => $total,
            'unread' => $unread,
            'read' => max(0, $total - $unread),
        ];
    }

    public function categoriesFor(User $user): array
    {
        return WorkspaceNotification::query()
            ->where('user_id', $user->id)
            ->select('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category')
            ->all();
    }

    public function markRead(User $user, string $notificationId): bool
    {
        $notification = WorkspaceNotification::query()
            ->where('user_id', $user->id)
            ->where('id', $notificationId)
            ->first();

        if (! $notification) {
            return false;
        }

        if ($notification->read_at === null) {
            $notification->forceFill(['read_at' => now()])->save();
        }

        return true;
    }

    public function markUnread(User $user, string $notificationId): bool
    {
        $notification = WorkspaceNotification::query()
            ->where('user_id', $user->id)
            ->where('id', $notificationId)
            ->first();

        if (! $notification) {
            return false;
        }

        if ($notification->read_at !== null) {
            $notification->forceFill(['read_at' => null])->save();
        }

        return true;
    }

    public function markAllRead(User $user): int
    {
        return WorkspaceNotification::query()
            ->where('user_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }

    public function serialize(WorkspaceNotification $n): array
    {
        return [
            'id' => $n->id,
            'category' => $n->category,
            'tone' => $n->tone,
            'icon' => $n->icon,
            'title_key' => $n->title_key,
            'title_params' => $n->title_params ?? [],
            'body_key' => $n->body_key,
            'body_params' => $n->body_params ?? [],
            'href' => $n->href,
            'is_read' => $n->read_at !== null,
            'read_at' => $n->read_at?->toIso8601String(),
            'timestamp' => $n->created_at?->toIso8601String(),
        ];
    }
}
