<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\SchoolYear;
use App\Models\StaffModulePermission;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@stocksync.local'],
            [
                'name' => 'System Admin',
                'password' => Hash::make('Admin@12345'),
                'role' => UserRole::ADMIN,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $head = User::updateOrCreate(
            ['email' => 'head@stocksync.local'],
            [
                'name' => 'Operations Head',
                'password' => Hash::make('Head@12345'),
                'role' => UserRole::HEAD,
                'override_pin' => Hash::make('123456'),
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $staff = User::updateOrCreate(
            ['email' => 'staff@stocksync.local'],
            [
                'name' => 'Counter Staff',
                'password' => Hash::make('Staff@12345'),
                'role' => UserRole::STAFF,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        StaffModulePermission::updateOrCreate(
            ['user_id' => $staff->id],
            [
                'can_access_pos' => true,
                'can_release_free_supplies' => true,
                'can_release_dept_requisitions' => true,
                'can_encode_dept_requisitions' => false,
                'can_stock_in' => false,
                'updated_by' => $head->id,
            ]
        );

        SchoolYear::updateOrCreate(
            ['name' => 'SY 2026-2027'],
            [
                'starts_at' => '2026-06-01',
                'ends_at' => '2027-05-31',
                'is_active' => true,
                'is_archived' => false,
            ]
        );

        $settings = [
            ['key' => 'school_name', 'value' => 'StockSync Academy', 'group' => 'branding', 'type' => 'string'],
            ['key' => 'receipt_header', 'value' => 'Official School Supplies Store', 'group' => 'branding', 'type' => 'string'],
            ['key' => 'receipt_footer', 'value' => 'Thank you! Please keep this receipt.', 'group' => 'branding', 'type' => 'string'],
            ['key' => 'portal_turnstile_enabled', 'value' => '1', 'group' => 'security', 'type' => 'boolean'],
            ['key' => 'single_session_enabled', 'value' => '1', 'group' => 'security', 'type' => 'boolean'],
            ['key' => 'portal_max_pin_attempts', 'value' => '5', 'group' => 'security', 'type' => 'integer'],
            ['key' => 'portal_lockout_minutes', 'value' => '15', 'group' => 'security', 'type' => 'integer'],
            ['key' => 'portal_pin_expiry_days', 'value' => '90', 'group' => 'security', 'type' => 'integer'],
            ['key' => 'recycle_bin_retention_days', 'value' => '30', 'group' => 'retention', 'type' => 'integer'],
        ];

        foreach ($settings as $setting) {
            SystemSetting::updateOrCreate(
                ['key' => $setting['key']],
                [...$setting, 'updated_by' => $admin->id]
            );
        }

        $categories = [
            'Office Supplies',
            'Writing Instruments',
            'Paper & Notebooks',
            'Student Kit Essentials',
        ];

        foreach ($categories as $name) {
            Category::updateOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'is_active' => true]
            );
        }
    }
}
