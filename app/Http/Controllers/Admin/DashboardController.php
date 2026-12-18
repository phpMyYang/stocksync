<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\Admin\SystemHealthService;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(SystemHealthService $healthService): Response
    {
        return Inertia::render('admin/dashboard', [
            'health' => $healthService->collect(),
        ]);
    }

    public function toggleMaintenance(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'message' => ['nullable', 'string', 'max:300'],
        ]);

        SystemSetting::updateOrCreate(
            ['key' => 'maintenance_mode_enabled'],
            [
                'value' => $validated['enabled'] ? '1' : '0',
                'group' => 'system',
                'type' => 'boolean',
                'updated_by' => $request->user()->id,
            ]
        );

        if (isset($validated['message'])) {
            SystemSetting::updateOrCreate(
                ['key' => 'maintenance_mode_message'],
                [
                    'value' => $validated['message'],
                    'group' => 'system',
                    'type' => 'string',
                    'updated_by' => $request->user()->id,
                ]
            );
        }

        AuditLogger::log(
            'system_maintenance',
            $validated['enabled'] ? 'maintenance_enabled' : 'maintenance_disabled',
            ($validated['enabled'] ? 'Enabled' : 'Disabled').' system maintenance mode.',
            null,
            ['message' => $validated['message'] ?? null]
        );

        return back()->with(
            $validated['enabled'] ? 'warning' : 'success',
            $validated['enabled'] ? 'Maintenance mode is now ACTIVE (Admin bypass enabled).' : 'Maintenance mode disabled. System is live.'
        );
    }
}
