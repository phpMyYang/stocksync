<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSystemSettingsRequest;
use App\Models\SchoolYear;
use App\Models\SystemSetting;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public function index(): Response
    {
        $settings = SystemSetting::query()->pluck('value', 'key');
        $schoolYears = SchoolYear::query()->latest('starts_at')->get();

        return Inertia::render('admin/settings/index', [
            'settings' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => ($settings['school_logo'] ?? '') !== '' ? $settings['school_logo'] : null,
                'receipt_header' => $settings['receipt_header'] ?? '',
                'receipt_footer' => $settings['receipt_footer'] ?? '',
                'school_address' => $settings['school_address'] ?? '',
                'school_mobile' => $settings['school_mobile'] ?? '',
                'school_telephone' => $settings['school_telephone'] ?? '',
                'school_email' => $settings['school_email'] ?? '',
                'social_facebook' => $settings['social_facebook'] ?? '',
                'social_instagram' => $settings['social_instagram'] ?? '',
                'social_whatsapp' => $settings['social_whatsapp'] ?? '',
                'portal_turnstile_enabled' => ($settings['portal_turnstile_enabled'] ?? '1') === '1',
                'single_session_enabled' => ($settings['single_session_enabled'] ?? '1') === '1',
                'portal_max_pin_attempts' => (int) ($settings['portal_max_pin_attempts'] ?? 5),
                'portal_lockout_minutes' => (int) ($settings['portal_lockout_minutes'] ?? 15),
                'portal_pin_expiry_days' => (int) ($settings['portal_pin_expiry_days'] ?? 90),
                'recycle_bin_retention_days' => (int) ($settings['recycle_bin_retention_days'] ?? 30),
            ],
            'schoolYears' => $schoolYears,
        ]);
    }

    public function update(UpdateSystemSettingsRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $userId = $request->user()->id;

        if ($request->hasFile('school_logo')) {
            $oldLogo = SystemSetting::where('key', 'school_logo')->value('value');
            if ($oldLogo) {
                Storage::disk('public')->delete($oldLogo);
            }
            $logoPath = $request->file('school_logo')->store('branding', 'public');
            SystemSetting::updateOrCreate(
                ['key' => 'school_logo'],
                ['value' => $logoPath, 'group' => 'branding', 'type' => 'string', 'updated_by' => $userId]
            );
        }

        $map = [
            'school_name' => ['group' => 'branding', 'type' => 'string', 'value' => $data['school_name']],
            'receipt_header' => ['group' => 'branding', 'type' => 'string', 'value' => $data['receipt_header'] ?? ''],
            'receipt_footer' => ['group' => 'branding', 'type' => 'string', 'value' => $data['receipt_footer'] ?? ''],
            'school_address' => ['group' => 'contact', 'type' => 'string', 'value' => $data['school_address'] ?? ''],
            'school_mobile' => ['group' => 'contact', 'type' => 'string', 'value' => $data['school_mobile'] ?? ''],
            'school_telephone' => ['group' => 'contact', 'type' => 'string', 'value' => $data['school_telephone'] ?? ''],
            'school_email' => ['group' => 'contact', 'type' => 'string', 'value' => $data['school_email'] ?? ''],
            'social_facebook' => ['group' => 'contact', 'type' => 'string', 'value' => $data['social_facebook'] ?? ''],
            'social_instagram' => ['group' => 'contact', 'type' => 'string', 'value' => $data['social_instagram'] ?? ''],
            'social_whatsapp' => ['group' => 'contact', 'type' => 'string', 'value' => $data['social_whatsapp'] ?? ''],
            'portal_turnstile_enabled' => ['group' => 'security', 'type' => 'boolean', 'value' => $data['portal_turnstile_enabled'] ? '1' : '0'],
            'portal_max_pin_attempts' => ['group' => 'security', 'type' => 'integer', 'value' => (string) $data['portal_max_pin_attempts']],
            'portal_lockout_minutes' => ['group' => 'security', 'type' => 'integer', 'value' => (string) $data['portal_lockout_minutes']],
            'portal_pin_expiry_days' => ['group' => 'security', 'type' => 'integer', 'value' => (string) $data['portal_pin_expiry_days']],
            'recycle_bin_retention_days' => ['group' => 'retention', 'type' => 'integer', 'value' => (string) $data['recycle_bin_retention_days']],
        ];

        if (array_key_exists('single_session_enabled', $data)) {
            $map['single_session_enabled'] = [
                'group' => 'security',
                'type' => 'boolean',
                'value' => $data['single_session_enabled'] ? '1' : '0',
            ];
        }

        foreach ($map as $key => $meta) {
            SystemSetting::updateOrCreate(
                ['key' => $key],
                [...$meta, 'updated_by' => $userId]
            );
        }

        AuditLogger::log('system_settings', 'updated_settings', 'Updated system branding, contact details, portal security, session policy, and retention settings.');

        return back()->with('success', 'System settings updated successfully.');
    }

    public function removeLogo(Request $request): RedirectResponse
    {
        $oldLogo = SystemSetting::where('key', 'school_logo')->value('value');
        if ($oldLogo) {
            Storage::disk('public')->delete($oldLogo);
        }

        SystemSetting::updateOrCreate(
            ['key' => 'school_logo'],
            ['value' => '', 'group' => 'branding', 'type' => 'string', 'updated_by' => $request->user()->id]
        );

        AuditLogger::log('system_settings', 'removed_school_logo', 'Removed custom school logo and restored default emblem.');

        return back()->with('info', 'School logo removed.');
    }

    public function storeSchoolYear(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50', 'unique:school_years,name'],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
            'set_active' => ['boolean'],
        ]);

        DB::transaction(function () use ($validated) {
            $activate = (bool) ($validated['set_active'] ?? false);
            if ($activate) {
                SchoolYear::where('is_active', true)->update(['is_active' => false]);
                SchoolYear::flushActiveCache();
            }

            $sy = SchoolYear::create([
                'name' => $validated['name'],
                'starts_at' => $validated['starts_at'],
                'ends_at' => $validated['ends_at'],
                'is_active' => $activate,
                'is_archived' => false,
            ]);

            AuditLogger::log('school_years', 'created_school_year', "Created School Year {$sy->name}.", $sy);
        });

        return back()->with('success', "School Year {$validated['name']} created.");
    }

    public function updateSchoolYear(Request $request, SchoolYear $schoolYear): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50', Rule::unique('school_years', 'name')->ignore($schoolYear->id)],
            'starts_at' => ['required', 'date'],
            'ends_at' => ['required', 'date', 'after:starts_at'],
        ]);

        $schoolYear->update($validated);
        AuditLogger::log('school_years', 'updated_school_year', "Updated School Year {$schoolYear->name}.", $schoolYear);

        return back()->with('success', "School Year {$schoolYear->name} updated.");
    }

    public function activateSchoolYear(SchoolYear $schoolYear): RedirectResponse
    {
        if ($schoolYear->is_archived) {
            return back()->with('error', 'Archived school years cannot be activated. Unarchive it first.');
        }

        DB::transaction(function () use ($schoolYear) {
            SchoolYear::where('is_active', true)->update(['is_active' => false]);
            SchoolYear::flushActiveCache();
            $schoolYear->update(['is_active' => true]);

            AuditLogger::log('school_years', 'activated_school_year', "Activated School Year {$schoolYear->name}.", $schoolYear);
        });

        return back()->with('success', "{$schoolYear->name} is now the active School Year.");
    }

    public function archiveSchoolYear(SchoolYear $schoolYear): RedirectResponse
    {
        if ($schoolYear->is_active) {
            return back()->with('error', 'Activate another School Year first before archiving the current one.');
        }

        $schoolYear->update(['is_archived' => true, 'is_active' => false]);
        AuditLogger::log('school_years', 'archived_school_year', "Archived School Year {$schoolYear->name}.", $schoolYear);

        return back()->with('info', "{$schoolYear->name} has been archived.");
    }

    public function unarchiveSchoolYear(SchoolYear $schoolYear): RedirectResponse
    {
        if (! $schoolYear->is_archived) {
            return back()->with('info', "{$schoolYear->name} is not archived.");
        }

        $schoolYear->update(['is_archived' => false]);
        AuditLogger::log('school_years', 'unarchived_school_year', "Unarchived School Year {$schoolYear->name}.", $schoolYear);

        return back()->with('success', "{$schoolYear->name} has been restored from archive.");
    }

    public function destroySchoolYear(SchoolYear $schoolYear): RedirectResponse
    {
        if ($schoolYear->is_active) {
            return back()->with('error', 'Activate another School Year first before moving this one to the Recycle Bin.');
        }

        $name = $schoolYear->name;
        $schoolYear->delete();

        AuditLogger::log('school_years', 'soft_deleted_school_year', "Moved School Year {$name} to Recycle Bin.", $schoolYear);

        return back()->with('warning', "School Year {$name} moved to Recycle Bin.");
    }
}
