<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCoreAccountRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class CoreAccountController extends Controller
{
    public function index(Request $request): Response
    {
        $accounts = User::query()
            ->whereIn('role', [UserRole::ADMIN->value, UserRole::HEAD->value])
            ->latest()
            ->paginate(PerPage::resolve($request, 10), ['id', 'name', 'email', 'role', 'is_active', 'created_at'])
            ->withQueryString();

        return Inertia::render('admin/accounts/index', [
            'accounts' => $accounts,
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

    public function toggleStatus(Request $request, User $account): RedirectResponse
    {
        abort_unless(in_array($account->role, [UserRole::ADMIN, UserRole::HEAD], true), 403);

        if ($account->id === $request->user()->id) {
            return back()->with('error', 'You cannot deactivate your own active Admin account.');
        }

        $account->update(['is_active' => ! $account->is_active]);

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

        $account->delete();

        AuditLogger::log(
            'core_accounts',
            'soft_deleted_account',
            "Moved {$account->role->value} account {$account->name} to Recycle Bin.",
            $account
        );

        return back()->with('warning', "{$account->name} moved to Recycle Bin.");
    }
}
