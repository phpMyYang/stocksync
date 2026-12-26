<?php

namespace App\Http\Controllers\Head;

use App\Enums\RequisitionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requisition\StoreDepartmentRequest;
use App\Models\Department;
use App\Services\AuditLogger;
use App\Services\Requisition\DepartmentPinService;
use App\Services\Requisition\DepartmentQuotaService;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class DepartmentController extends Controller
{
    public function index(Request $request, DepartmentQuotaService $quotaService): Response
    {
        $paginator = Department::query()
            ->withCount('requisitions')
            ->orderBy('name')
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        $spendMap = $quotaService->monthlySpendMap($paginator->getCollection()->pluck('id')->all());

        $departments = $paginator->through(function (Department $d) use ($spendMap, $quotaService) {
            $used = $spendMap[$d->id] ?? 0.0;
            $quota = $d->monthly_quota !== null ? (float) $d->monthly_quota : null;

            return [
                'id' => $d->id,
                'name' => $d->name,
                'code' => $d->code,
                'contact_person' => $d->contact_person,
                'monthly_quota' => $d->monthly_quota,
                'quota_summary' => $quotaService->formatSummary($quota, $used),
                'pin_expires_at' => PhDate::date($d->pin_expires_at),
                'is_pin_expired' => $d->pin_expires_at?->isPast() ?? false,
                'is_locked' => $d->pin_locked_until?->isFuture() ?? false,
                'pin_locked_until' => PhDate::dateTime($d->pin_locked_until),
                'failed_pin_attempts' => $d->failed_pin_attempts,
                'is_active' => $d->is_active,
                'requisitions_count' => $d->requisitions_count,
            ];
        });

        return Inertia::render('head/departments/index', [
            'departments' => $departments,
            'revealedPin' => $request->session()->pull('revealed_department_pin'),
        ]);
    }

    public function store(StoreDepartmentRequest $request, DepartmentPinService $pinService): RedirectResponse
    {
        $data = $request->validated();
        $plainPin = ! empty($data['custom_pin']) ? $data['custom_pin'] : $pinService->generatePlainPin();
        $policy = $pinService->policy();

        $department = Department::create([
            'name' => trim($data['name']),
            'code' => strtoupper(trim($data['code'])),
            'contact_person' => $data['contact_person'] ?? null,
            'monthly_quota' => $data['monthly_quota'] !== '' && $data['monthly_quota'] !== null ? $data['monthly_quota'] : null,
            'access_pin_hash' => Hash::make($plainPin),
            'pin_expires_at' => now()->addDays($policy['expiry_days']),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);

        AuditLogger::log('departments', 'created_department', "Created department {$department->name} ({$department->code}).", $department);

        return back()
            ->with('revealed_department_pin', [
                'department' => "{$department->name} ({$department->code})",
                'pin' => $plainPin,
                'expires_at' => PhDate::date($department->pin_expires_at),
            ])
            ->with('success', "Department '{$department->name}' created with a new 6-digit PIN.");
    }

    public function update(StoreDepartmentRequest $request, Department $department): RedirectResponse
    {
        $data = $request->validated();

        $department->update([
            'name' => trim($data['name']),
            'code' => strtoupper(trim($data['code'])),
            'contact_person' => $data['contact_person'] ?? null,
            'monthly_quota' => $data['monthly_quota'] !== '' && $data['monthly_quota'] !== null ? $data['monthly_quota'] : null,
            'is_active' => (bool) ($data['is_active'] ?? $department->is_active),
        ]);

        AuditLogger::log('departments', 'updated_department', "Updated department {$department->name} ({$department->code}).", $department);

        return back()->with('success', "Department '{$department->name}' updated.");
    }

    public function rotatePin(Request $request, Department $department, DepartmentPinService $pinService): RedirectResponse
    {
        $validated = $request->validate([
            'custom_pin' => ['nullable', 'digits:6'],
        ]);

        $plainPin = $pinService->rotatePin($department, $validated['custom_pin'] ?? null);
        AuditLogger::log('departments', 'rotated_pin', "Rotated Access PIN for {$department->name} ({$department->code}).", $department);

        return back()
            ->with('revealed_department_pin', [
                'department' => "{$department->name} ({$department->code})",
                'pin' => $plainPin,
                'expires_at' => PhDate::date($department->fresh()->pin_expires_at),
            ])
            ->with('success', "Access PIN rotated for {$department->name}. Share it securely with the department representative.");
    }

    public function unlockPin(Department $department): RedirectResponse
    {
        $department->update([
            'failed_pin_attempts' => 0,
            'pin_locked_until' => null,
        ]);

        AuditLogger::log('departments', 'unlocked_pin', "Unlocked Access PIN for {$department->name}.", $department);

        return back()->with('info', "PIN lock cleared for {$department->name}.");
    }

    public function destroy(Department $department): RedirectResponse
    {
        $hasActiveRequisitions = $department->requisitions()
            ->whereIn('status', [
                RequisitionStatus::PENDING,
                RequisitionStatus::APPROVED,
                RequisitionStatus::PARTIALLY_APPROVED,
                RequisitionStatus::READY_FOR_PICKUP,
            ])
            ->exists();

        if ($hasActiveRequisitions) {
            return back()->with(
                'error',
                "Cannot archive department '{$department->name}' while it still has pending or approved requisitions awaiting release."
            );
        }

        $department->delete();
        AuditLogger::log('departments', 'deleted_department', "Moved department {$department->name} to Recycle Bin.", $department);

        return back()->with('warning', "Department '{$department->name}' moved to Recycle Bin.");
    }
}
