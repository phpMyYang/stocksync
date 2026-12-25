<?php

namespace App\Actions\Staff;

use App\Models\StaffModulePermission;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Support\Facades\DB;

class UpdateStaffPermissionsAction
{
    public function execute(User $staff, array $permissions, User $head): StaffModulePermission
    {
        $normalized = [
            'can_access_pos' => (bool) $permissions['can_access_pos'],
            'can_release_free_supplies' => (bool) $permissions['can_release_free_supplies'],
            'can_release_dept_requisitions' => (bool) $permissions['can_release_dept_requisitions'],
            'can_encode_dept_requisitions' => (bool) $permissions['can_encode_dept_requisitions'],
            'can_stock_in' => (bool) $permissions['can_stock_in'],
        ];

        $record = DB::transaction(function () use ($staff, $normalized, $head) {
            $record = StaffModulePermission::withTrashed()
                ->where('user_id', $staff->id)
                ->first();

            if ($record) {
                if ($record->trashed()) {
                    $record->restore();
                }

                $record->update([
                    ...$normalized,
                    'updated_by' => $head->id,
                ]);
            } else {
                $record = StaffModulePermission::create([
                    'user_id' => $staff->id,
                    ...$normalized,
                    'updated_by' => $head->id,
                ]);
            }

            AuditLogger::log(
                'staff_management',
                'updated_permissions',
                "Updated module permissions for {$staff->name}.",
                $staff,
                $normalized,
                $head
            );

            return $record;
        });

        RealtimeBroadcaster::notifyStaff(
            userId: $staff->id,
            type: 'permissions.updated',
            title: 'Module Permissions Updated',
            message: "{$head->name} updated your operational module access.",
            severity: 'info',
            meta: ['permissions' => $normalized]
        );

        return $record;
    }
}
