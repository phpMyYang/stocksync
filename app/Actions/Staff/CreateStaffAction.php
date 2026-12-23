<?php

namespace App\Actions\Staff;

use App\Enums\UserRole;
use App\Models\StaffModulePermission;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CreateStaffAction
{
    public function execute(array $data, User $head): User
    {
        return DB::transaction(function () use ($data, $head) {
            $contact = ($data['contact_number'] ?? '') !== '' ? $data['contact_number'] : null;

            $staff = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'contact_number' => $contact,
                'password' => Hash::make($data['password']),
                'role' => UserRole::STAFF,
                'is_active' => true,
                'email_verified_at' => null,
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

            AuditLogger::log(
                'staff_management',
                'created_staff',
                "Created staff account {$staff->name} ({$staff->email}) and dispatched email verification.",
                $staff,
                ['contact_number' => $contact],
                $head
            );

            return $staff;
        });
    }
}
