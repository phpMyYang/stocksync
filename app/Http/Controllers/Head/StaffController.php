<?php

namespace App\Http\Controllers\Head;

use App\Actions\Staff\CreateStaffAction;
use App\Actions\Staff\UpdateStaffPermissionsAction;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Head\StoreStaffRequest;
use App\Http\Requests\Head\UpdateStaffPermissionsRequest;
use App\Http\Requests\Head\UpdateStaffRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Realtime\RealtimeBroadcaster;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StaffController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'search' => trim($request->string('search')->toString()),
            'status' => $request->string('status')->toString(),
        ];

        $staffMembers = User::query()
            ->where('role', UserRole::STAFF)
            ->with('staffPermissions')
            ->when($filters['search'] !== '', function ($q) use ($filters) {
                $like = '%'.addcslashes($filters['search'], '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('contact_number', 'like', $like);
                });
            })
            ->when($filters['status'] === 'active', fn ($q) => $q->where('is_active', true))
            ->when($filters['status'] === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString()
            ->through(fn (User $staff) => [
                'id' => $staff->id,
                'name' => $staff->name,
                'email' => $staff->email,
                'contact_number' => ($staff->getAttributes()['contact_number'] ?? null),
                'is_active' => $staff->is_active,
                'email_verified_at' => $staff->email_verified_at?->toISOString(),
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
            'filters' => $filters,
        ]);
    }

    public function store(StoreStaffRequest $request, CreateStaffAction $action): RedirectResponse
    {
        $staff = $action->execute($request->validated(), $request->user());
        $mailSent = $this->sendVerificationEmail($staff, 'staff account creation');

        AuditLogger::log(
            'staff_management',
            'created_staff',
            "Created staff account {$staff->name} ({$staff->email}) and dispatched email verification.",
            $staff,
            [
                'contact_number' => ($staff->getAttributes()['contact_number'] ?? null),
                'verification_email_sent' => $mailSent,
            ]
        );

        if (! $mailSent) {
            return back()->with(
                'warning',
                "Staff account created for {$staff->name}, but the verification email could not be sent. Please check your SMTP/mail settings."
            );
        }

        return back()->with(
            'success',
            "Staff account created for {$staff->name}. A verification email has been sent to {$staff->email}."
        );
    }

    public function update(UpdateStaffRequest $request, User $staff): RedirectResponse
    {
        $data = $request->validated();
        $currentContact = ($staff->getAttributes()['contact_number'] ?? null) ?: null;
        $nextContact = ($data['contact_number'] ?? '') !== '' ? $data['contact_number'] : null;

        $hasChanges = $staff->name !== $data['name']
            || strcasecmp($staff->email, $data['email']) !== 0
            || $currentContact !== $nextContact;

        if (! $hasChanges) {
            return back()->with('info', "No changes detected for {$staff->name}.");
        }

        $staff->forceFill([
            'name' => $data['name'],
            'email' => $data['email'],
            'contact_number' => $nextContact,
            'email_verified_at' => null,
            'email_verification_token' => null,
            'email_verification_expires_at' => null,
            'remember_token' => Str::random(60),
        ])->save();

        $this->revokeUserSessions($staff, 'Your account details were updated. Please verify your email and sign in again.');
        $mailSent = $this->sendVerificationEmail($staff, 'staff account update');

        AuditLogger::log(
            'staff_management',
            'updated_staff',
            "Updated staff account {$staff->name} ({$staff->email}); account marked unverified and sessions revoked.",
            $staff,
            ['verification_email_sent' => $mailSent]
        );

        if (! $mailSent) {
            return back()->with(
                'warning',
                "Updated {$staff->name} and revoked active sessions, but the re-verification email failed to send."
            );
        }

        return back()->with(
            'success',
            "Updated {$staff->name}. Active sessions were signed out and a verification email was sent to {$staff->email}."
        );
    }

    public function resetPassword(Request $request, User $staff): RedirectResponse
    {
        $this->authorize('updateStaff', $staff);

        $validated = $request->validate([
            'password' => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()->symbols()],
        ]);

        $staff->forceFill([
            'password' => Hash::make($validated['password']),
            'email_verified_at' => null,
            'email_verification_token' => null,
            'email_verification_expires_at' => null,
            'remember_token' => Str::random(60),
        ])->save();

        $this->revokeUserSessions($staff, 'Your password was reset by the Operations Head. Please verify your email and sign in again.');
        $mailSent = $this->sendVerificationEmail($staff, 'staff password reset');

        AuditLogger::log(
            'staff_management',
            'reset_staff_password',
            "Reset password for staff account {$staff->name}; account marked unverified and sessions revoked.",
            $staff,
            ['verification_email_sent' => $mailSent]
        );

        if (! $mailSent) {
            return back()->with(
                'warning',
                "Password reset for {$staff->name} and active sessions revoked, but the verification email failed to send."
            );
        }

        return back()->with(
            'success',
            "Password reset for {$staff->name}. Active sessions were signed out and a verification email was sent to {$staff->email}."
        );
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

        if (! $staff->is_active) {
            $staff->forceFill(['remember_token' => Str::random(60)])->save();
            $this->revokeUserSessions($staff, 'Your account has been deactivated by the Operations Head.');
        }

        AuditLogger::log(
            'staff_management',
            $staff->is_active ? 'activated_staff' : 'deactivated_staff',
            ($staff->is_active ? 'Activated' : 'Deactivated')." staff account {$staff->name}.",
            $staff
        );

        return back()->with('info', $staff->name.' is now '.($staff->is_active ? 'active' : 'deactivated').'.');
    }

    public function destroy(Request $request, User $staff): RedirectResponse
    {
        $this->authorize('updateStaff', $staff);

        $staff->forceFill(['remember_token' => Str::random(60)])->save();
        $this->revokeUserSessions($staff, 'Your account has been moved to the Recycle Bin.');
        $staff->delete();

        AuditLogger::log(
            'staff_management',
            'soft_deleted_staff',
            "Moved staff account {$staff->name} to Recycle Bin.",
            $staff
        );

        return back()->with('warning', "{$staff->name} moved to Recycle Bin.");
    }

    private function revokeUserSessions(User $staff, string $reason): void
    {
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $staff->id)->delete();
        }

        RealtimeBroadcaster::forceLogoutUser((string) $staff->id, $reason);
    }

    private function sendVerificationEmail(User $staff, string $context): bool
    {
        try {
            $staff->sendEmailVerificationNotification();

            return true;
        } catch (Throwable $e) {
            Log::error("Verification email failed during {$context} for {$staff->email}: ".$e->getMessage());

            return false;
        }
    }
}
