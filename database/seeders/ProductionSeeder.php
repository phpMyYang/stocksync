<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class ProductionSeeder extends Seeder
{
    public function run(): void
    {
        $adminEmail = trim((string) env('PROD_ADMIN_EMAIL', ''));
        $adminPassword = (string) env('PROD_ADMIN_PASSWORD', '');
        $adminName = trim((string) env('PROD_ADMIN_NAME', 'System Administrator'));
        $schoolName = trim((string) env('PROD_SCHOOL_NAME', 'StockSync Academy'));

        if ($adminEmail === '' || ! filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('PROD_ADMIN_EMAIL must be set to a valid email address before running ProductionSeeder.');
        }

        if (strlen($adminPassword) < 12) {
            throw new RuntimeException('PROD_ADMIN_PASSWORD must be at least 12 characters long.');
        }

        $admin = User::firstOrCreate(
            ['email' => Str::lower($adminEmail)],
            [
                'name' => $adminName !== '' ? $adminName : 'System Administrator',
                'password' => Hash::make($adminPassword),
                'role' => UserRole::ADMIN,
                'is_active' => true,
                'email_verified_at' => now(),
            ]
        );

        $year = (int) now('Asia/Manila')->format('Y');
        SchoolYear::firstOrCreate(
            ['name' => sprintf('SY %d-%d', $year, $year + 1)],
            [
                'starts_at' => sprintf('%d-06-01', $year),
                'ends_at' => sprintf('%d-05-31', $year + 1),
                'is_active' => true,
                'is_archived' => false,
            ]
        );

        $settings = [
            ['key' => 'school_name', 'value' => $schoolName, 'group' => 'branding', 'type' => 'string'],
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
            SystemSetting::firstOrCreate(
                ['key' => $setting['key']],
                [...$setting, 'updated_by' => $admin->id]
            );
        }

        foreach (['Office Supplies', 'Writing Instruments', 'Paper & Notebooks', 'Student Kit Essentials'] as $name) {
            Category::firstOrCreate(
                ['slug' => Str::slug($name)],
                ['name' => $name, 'is_active' => true]
            );
        }
    }
}
