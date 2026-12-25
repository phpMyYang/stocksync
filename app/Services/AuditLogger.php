<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class AuditLogger
{
    public static function log(
        string $module,
        string $action,
        string $description,
        ?Model $auditable = null,
        array $properties = [],
        ?User $actor = null
    ): ActivityLog {
        $req = app()->bound('request') ? request() : null;
        $user = $actor ?? $req?->user();
        $isCliExecution = app()->runningInConsole() && ! app()->runningUnitTests();

        return ActivityLog::create([
            'user_id' => $user?->id,
            'module' => $module,
            'action' => $action,
            'auditable_type' => $auditable ? $auditable::class : null,
            'auditable_id' => $auditable?->getKey(),
            'description' => $description,
            'properties' => empty($properties) ? null : $properties,
            'ip_address' => $isCliExecution ? null : $req?->ip(),
            'user_agent' => $isCliExecution ? 'console/queue' : $req?->userAgent(),
        ]);
    }
}
