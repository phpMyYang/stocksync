<?php

namespace App\Actions\Staff;

use App\Models\ActivityLog;
use App\Models\StaffModulePermission;
use App\Models\User;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Support\Facades\DB;

class UpdateStaffPermissionsAction
{
    public function execute(User $staff, array $permissions, User $head): StaffModulePermission
    {
        $record = DB::transaction(function () use ($staff, $permissions, $head) {
            $record = StaffModulePermission::updateOrCreate(
                ['user_id' => $staff->id],
                [
                    'can_access_pos' => (bool) $permissions['can_access_pos'],
                    'can_release_free_supplies' => (bool) $permissions['can_release_free_supplies'],
                    'can_release_dept_requisitions' => (bool) $permissions['can_release_dept_requisitions'],
                    'can_encode_dept_requisitions' => (bool) $permissions['can_encode_dept_requisitions'],
                    'can_stock_in' => (bool) $permissions['can_stock_in'],
                    'updated_by' => $head->id,
                ]
            );

            ActivityLog::create([
                'user_id' => $head->id,
                'module' => 'staff_management',
                'action' => 'updated_permissions',
                'auditable_type' => User::class,
                'auditable_id' => $staff->id,
                'description' => "Updated module permissions for {$staff->name}.",
                'properties' => $permissions,
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
            ]);

            return $record;
        });

        RealtimeBroadcaster::notifyStaff(
            userId: $staff->id,
            type: 'permissions.updated',
            title: 'Module Permissions Updated',
            message: "{$head->name} updated your operational module access.",
            severity: 'info'
        );

        return $record;
    }
}
