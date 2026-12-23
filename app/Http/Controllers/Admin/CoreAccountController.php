<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCoreAccountRequest;
use App\Http\Requests\Admin\UpdateCoreAccountRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class CoreAccountController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'search' => trim($request->string('search')->toString()),
            'role' => in_array($request->string('role')->toString(), [UserRole::ADMIN->value, UserRole::HEAD->value], true)
                ? $request->string('role')->toString()
                : '',
            'status' => in_array($request->string('status')->toString(), ['active', 'inactive'], true)
                ? $request->string('status')->toString()
                : '',
        ];

        $accounts = User::query()
            ->whereIn('role', [UserRole::ADMIN->value, UserRole::HEAD->value])
            ->when($filters['search'] !== '', function ($q) use ($filters) {
                $like = '%'.addcslashes($filters['search'], '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like);
                });
            })
            ->when($filters['role'] !== '', fn ($q) => $q->where('role', $filters['role']))
            ->when($filters['status'] !== '', fn ($q) => $q->where('is_active', $filters['status'] === 'active'))
            ->latest()
            ->paginate(PerPage::resolve($request, 10), ['id', 'name', 'email', 'role', 'is_active', 'email_verified_at', 'override_pin', 'created_at'])
            ->withQueryString()
            ->through(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role?->value ?? (string) $user->role,
                'is_active' => (bool) $user->is_active,
                'email_verified_at' => $user->email_verified_at?->toISOString(),
                'has_override_pin' => ! empty($user->override_pin),
                'created_at' => $user->created_at?->toISOString(),
            ]);

        return Inertia::render('admin/accounts/index', [
            'accounts' => $accounts,
            'filters' => $filters,
        ]);
    }

    public function store(StoreCoreAccountRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $data['role'],
            'password' => Hash::make($data['password']),
            'override_pin' => ! empty($data['override_pin']) ? Hash::make($data['override_pin']) : null,
            'is_active' => true,
            'email_verified_at' => now(),
        ]);

        AuditLogger::log(
            'core_accounts',
            'created_account',
            "Created {$data['role']} account for {$user->name} ({$user->email}).",
            $user
        );

        return back()->with('success', "Created {$data['role']} account for {$user->name}.");
    }

    public function update(UpdateCoreAccountRequest $request, User $account): RedirectResponse
    {
        abort_unless(in_array($account->role, [UserRole::ADMIN, UserRole::HEAD], true), 403);

        $data = $request->validated();
        $oldRole = $account->role->value;
        $newRole = $data['role'];

        if ($account->id === $request->user()->id && $newRole !== UserRole::ADMIN->value) {
            return back()->with('error', 'You cannot demote your own active Admin account.');
        }

        if ($oldRole === UserRole::ADMIN->value && $newRole !== UserRole::ADMIN->value && ! $this->hasOtherActiveAdmin($account)) {
            return back()->with('error', 'Cannot change role of the last remaining active Admin account.');
        }

        $updates = [
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $newRole,
        ];

        if (! empty($data['override_pin'])) {
            $updates['override_pin'] = Hash::make($data['override_pin']);
        }

        $account->update($updates);

        if ($oldRole !== $newRole) {
            $this->revokeUserSessions($account);
        }

        AuditLogger::log(
            'core_accounts',
            'updated_account',
            "Updated {$account->role->value} account {$account->name} ({$account->email}).",
            $account,
            ['old_role' => $oldRole, 'new_role' => $newRole]
        );

        return back()->with('success', "Updated account details for {$account->name}.");
    }

    public function toggleStatus(Request $request, User $account): RedirectResponse
    {
        abort_unless(in_array($account->role, [UserRole::ADMIN, UserRole::HEAD], true), 403);

        if ($account->id === $request->user()->id) {
            return back()->with('error', 'You cannot deactivate your own active Admin account.');
        }

        if ($account->is_active && $account->role === UserRole::ADMIN && ! $this->hasOtherActiveAdmin($account)) {
            return back()->with('error', 'Cannot deactivate the last remaining active Admin account.');
        }

        $account->update(['is_active' => ! $account->is_active]);

        if (! $account->is_active) {
            $this->revokeUserSessions($account);
        }

        AuditLogger::log(
            'core_accounts',
            $account->is_active ? 'activated_account' : 'deactivated_account',
            ($account->is_active ? 'Activated' : 'Deactivated')." {$account->role->value} account {$account->name}.",
            $account
        );

        return back()->with('info', "{$account->name} is now ".($account->is_active ? 'active' : 'deactivated').'.');
    }

    public function resetPassword(Request $request, User $account): RedirectResponse
    {
        abort_unless(in_array($account->role, [UserRole::ADMIN, UserRole::HEAD], true), 403);

        $validated = $request->validate([
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $account->update(['password' => Hash::make($validated['password'])]);

        if ($account->id !== $request->user()->id) {
            $this->revokeUserSessions($account);
        }

        AuditLogger::log(
            'core_accounts',
            'reset_password',
            "Reset password for {$account->role->value} account {$account->name}.",
            $account
        );

        return back()->with('success', "Password reset for {$account->name}.");
    }

    public function destroy(Request $request, User $account): RedirectResponse
    {
        abort_unless(in_array($account->role, [UserRole::ADMIN, UserRole::HEAD], true), 403);

        if ($account->id === $request->user()->id) {
            return back()->with('error', 'You cannot move your own account to the Recycle Bin.');
        }

        if ($account->role === UserRole::ADMIN && ! $this->hasOtherActiveAdmin($account)) {
            return back()->with('error', 'Cannot archive the last remaining active Admin account.');
        }

        $this->revokeUserSessions($account);
        $account->delete();

        AuditLogger::log(
            'core_accounts',
            'soft_deleted_account',
            "Moved {$account->role->value} account {$account->name} to Recycle Bin.",
            $account
        );

        return back()->with('warning', "{$account->name} moved to Recycle Bin.");
    }

    private function hasOtherActiveAdmin(User $excluding): bool
    {
        return User::query()
            ->where('role', UserRole::ADMIN->value)
            ->where('is_active', true)
            ->where('id', '!=', $excluding->id)
            ->exists();
    }

    private function revokeUserSessions(User $account): void
    {
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $account->id)->delete();
        }
    }
}
