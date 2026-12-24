<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreCoreAccountRequest;
use App\Http\Requests\Admin\UpdateCoreAccountRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Realtime\RealtimeBroadcaster;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class CoreAccountController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = [
            'search' => trim($request->string('search')->toString()),
            'role' => $request->string('role')->toString(),
            'status' => $request->string('status')->toString(),
        ];

        $accounts = User::query()
            ->whereIn('role', [UserRole::ADMIN->value, UserRole::HEAD->value])
            ->when($filters['search'] !== '', function ($q) use ($filters) {
                $like = '%'.addcslashes($filters['search'], '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('email', 'like', $like)
                        ->orWhere('contact_number', 'like', $like);
                });
            })
            ->when(
                in_array($filters['role'], [UserRole::ADMIN->value, UserRole::HEAD->value], true),
                fn ($q) => $q->where('role', $filters['role'])
            )
            ->when($filters['status'] === 'active', fn ($q) => $q->where('is_active', true))
            ->when($filters['status'] === 'inactive', fn ($q) => $q->where('is_active', false))
            ->latest()
            ->paginate(PerPage::resolve($request, 10), ['id', 'name', 'email', 'contact_number', 'role', 'is_active', 'email_verified_at', 'created_at'])
            ->withQueryString();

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
            'contact_number' => $data['contact_number'] ?? null,
            'role' => $data['role'],
            'password' => Hash::make($data['password']),
            'override_pin' => $data['role'] === UserRole::HEAD->value && ! empty($data['override_pin']) ? Hash::make($data['override_pin']) : null,
            'is_active' => true,
            'email_verified_at' => null,
        ]);

        $mailSent = $this->sendVerificationEmail($user, 'core account creation');

        AuditLogger::log(
            'core_accounts',
            'created_account',
            "Created {$data['role']} account for {$user->name} ({$user->email}) and dispatched email verification.",
            $user,
            ['verification_email_sent' => $mailSent]
        );

        if (! $mailSent) {
            return back()->with(
                'warning',
                "Created {$data['role']} account for {$user->name}, but the verification email could not be sent. Please check your SMTP/mail settings."
            );
        }

        return back()->with(
            'success',
            "Created {$data['role']} account for {$user->name}. A verification email has been sent to {$user->email}."
        );
    }

    public function update(UpdateCoreAccountRequest $request, User $account): RedirectResponse
    {
        abort_unless(in_array($account->role, [UserRole::ADMIN, UserRole::HEAD], true), 403);

        $data = $request->validated();
        $oldRole = $account->role->value;
        $newRole = $data['role'];
        $isSelf = $account->id === $request->user()->id;

        if ($isSelf && $newRole !== UserRole::ADMIN->value) {
            return back()->with('error', 'You cannot demote your own active Admin account.');
        }

        if ($oldRole === UserRole::ADMIN->value && $newRole !== UserRole::ADMIN->value && ! $this->hasOtherActiveAdmin($account)) {
            return back()->with('error', 'Cannot change role of the last remaining active Admin account.');
        }

        $nextContact = ($data['contact_number'] ?? '') !== '' ? $data['contact_number'] : null;
        $pinChanged = $newRole === UserRole::HEAD->value && ! empty($data['override_pin']);
        $hasChanges = $account->name !== $data['name']
            || strcasecmp($account->email, $data['email']) !== 0
            || ($account->contact_number ?: null) !== $nextContact
            || $oldRole !== $newRole
            || $pinChanged;

        if (! $hasChanges) {
            return back()->with('info', "No changes detected for {$account->name}.");
        }

        $updates = [
            'name' => $data['name'],
            'email' => $data['email'],
            'contact_number' => $nextContact,
            'role' => $newRole,
            'email_verified_at' => null,
            'email_verification_token' => null,
            'email_verification_expires_at' => null,
        ];

        if ($newRole !== UserRole::HEAD->value) {
            $updates['override_pin'] = null;
        } elseif ($pinChanged) {
            $updates['override_pin'] = Hash::make($data['override_pin']);
        }

        $account->forceFill([...$updates, 'remember_token' => Str::random(60)])->save();
        $this->revokeUserSessions($account, 'Your account details were updated. Please verify your email and sign in again.');

        $mailSent = $this->sendVerificationEmail($account, 'core account update');

        AuditLogger::log(
            'core_accounts',
            'updated_account',
            "Updated {$account->role->value} account {$account->name} ({$account->email}); account marked unverified and sessions revoked.",
            $account,
            [
                'old_role' => $oldRole,
                'new_role' => $newRole,
                'verification_email_sent' => $mailSent,
            ]
        );

        if ($isSelf) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()
                ->route('login')
                ->with(
                    $mailSent ? 'warning' : 'error',
                    $mailSent
                        ? "Your account details were updated. For security, you have been signed out and a new verification link was sent to {$account->email}."
                        : 'Your account details were updated and you have been signed out, but the verification email failed to send. Please check SMTP settings.'
                );
        }

        if (! $mailSent) {
            return back()->with(
                'warning',
                "Updated {$account->name} and revoked active sessions, but the re-verification email failed to send. Please check SMTP settings."
            );
        }

        return back()->with(
            'success',
            "Updated {$account->name}. Account is now unverified, active sessions were signed out, and a verification email was sent to {$account->email}."
        );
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
            $account->forceFill(['remember_token' => Str::random(60)])->save();
            $this->revokeUserSessions($account, 'Your account has been deactivated by an administrator.');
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
            'password' => ['required', 'confirmed', Password::min(8)->mixedCase()->numbers()->symbols()],
        ]);

        $isSelf = $account->id === $request->user()->id;

        $account->forceFill([
            'password' => Hash::make($validated['password']),
            'email_verified_at' => null,
            'email_verification_token' => null,
            'email_verification_expires_at' => null,
            'remember_token' => Str::random(60),
        ])->save();

        $this->revokeUserSessions($account, 'Your password was reset. Please verify your email and sign in again.');
        $mailSent = $this->sendVerificationEmail($account, 'core account password reset');

        AuditLogger::log(
            'core_accounts',
            'reset_password',
            "Reset password for {$account->role->value} account {$account->name}; account marked unverified and sessions revoked.",
            $account,
            ['verification_email_sent' => $mailSent]
        );

        if ($isSelf) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()
                ->route('login')
                ->with(
                    $mailSent ? 'warning' : 'error',
                    $mailSent
                        ? "Your password was reset. For security, you have been signed out and a verification link was sent to {$account->email}."
                        : 'Your password was reset and you have been signed out, but the verification email failed to send.'
                );
        }

        if (! $mailSent) {
            return back()->with(
                'warning',
                "Password reset for {$account->name} and active sessions revoked, but the verification email failed to send."
            );
        }

        return back()->with(
            'success',
            "Password reset for {$account->name}. Active sessions were signed out and a verification email was sent to {$account->email}."
        );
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

        $account->forceFill(['remember_token' => Str::random(60)])->save();
        $this->revokeUserSessions($account, 'Your account has been moved to the Recycle Bin.');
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

    private function revokeUserSessions(User $account, string $reason = 'Your session has ended for security reasons. Please sign in again.'): void
    {
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')->where('user_id', $account->id)->delete();
        }

        RealtimeBroadcaster::forceLogoutUser((string) $account->id, $reason);
    }

    private function sendVerificationEmail(User $account, string $context): bool
    {
        try {
            $account->sendEmailVerificationNotification();

            return true;
        } catch (Throwable $e) {
            Log::error("Verification email failed during {$context} for {$account->email}: ".$e->getMessage());

            return false;
        }
    }
}
