<?php

namespace App\Http\Controllers\Head;

use App\Actions\Staff\CreateStaffAction;
use App\Actions\Staff\UpdateStaffPermissionsAction;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Head\StoreStaffRequest;
use App\Http\Requests\Head\UpdateStaffPermissionsRequest;
use App\Models\User;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $staffMembers = User::query()
            ->where('role', UserRole::STAFF)
            ->with('staffPermissions')
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString()
            ->through(fn (User $staff) => [
                'id' => $staff->id,
                'name' => $staff->name,
                'email' => $staff->email,
                'is_active' => $staff->is_active,
                'permissions' => [
                    'can_access_pos' => (bool) ($staff->staffPermissions?->can_access_pos ?? false),
                    'can_release_free_supplies' => (bool) ($staff->staffPermissions?->can_release_free_supplies ?? false),
                    'can_release_dept_requisitions' => (bool) ($staff->staffPermissions?->can_release_dept_requisitions ?? false),
                    'can_encode_dept_requisitions' => (bool) ($staff->staffPermissions?->can_encode_dept_requisitions ?? false),
                    'can_stock_in' => (bool) ($staff->staffPermissions?->can_stock_in ?? false),
                ],
            ]);

        return Inertia::render('head/staff/index', [
            'staffMembers' => $staffMembers,
        ]);
    }

    public function store(StoreStaffRequest $request, CreateStaffAction $action): RedirectResponse
    {
        $action->execute($request->validated(), $request->user());

        return back()->with('success', 'Staff account created with assigned module permissions.');
    }

    public function updatePermissions(
        UpdateStaffPermissionsRequest $request,
        User $staff,
        UpdateStaffPermissionsAction $action
    ): RedirectResponse {
        $action->execute($staff, $request->validated(), $request->user());

        return back()->with('success', "Permissions updated for {$staff->name}.");
    }

    public function toggleStatus(Request $request, User $staff): RedirectResponse
    {
        $this->authorize('updateStaff', $staff);

        $staff->update(['is_active' => ! $staff->is_active]);

        return back()->with('info', $staff->name.' is now '.($staff->is_active ? 'active' : 'deactivated').'.');
    }
}
