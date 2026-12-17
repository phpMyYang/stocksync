<?php

namespace App\Actions\Staff;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\StaffModulePermission;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CreateStaffAction
{
    public function execute(array $data, User $head): User
    {
        return DB::transaction(function () use ($data, $head) {
            $staff = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => Hash::make($data['password']),
                'role' => UserRole::STAFF,
                'is_active' => true,
                'email_verified_at' => now(),
            ]);

            StaffModulePermission::create([
                'user_id' => $staff->id,
                'can_access_pos' => (bool) ($data['can_access_pos'] ?? false),
                'can_release_free_supplies' => (bool) ($data['can_release_free_supplies'] ?? false),
                'can_release_dept_requisitions' => (bool) ($data['can_release_dept_requisitions'] ?? false),
                'can_encode_dept_requisitions' => (bool) ($data['can_encode_dept_requisitions'] ?? false),
                'can_stock_in' => (bool) ($data['can_stock_in'] ?? false),
                'updated_by' => $head->id,
            ]);

            ActivityLog::create([
                'user_id' => $head->id,
                'module' => 'staff_management',
                'action' => 'created_staff',
                'auditable_type' => User::class,
                'auditable_id' => $staff->id,
                'description' => "Created staff account {$staff->name} ({$staff->email}).",
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
            ]);

            return $staff;
        });
    }
}
