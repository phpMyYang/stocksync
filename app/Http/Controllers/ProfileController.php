<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render('settings/profile', [
            'user' => [
                'id' => $request->user()->id,
                'name' => $request->user()->name,
                'email' => $request->user()->email,
                'contact_number' => ($request->user()->getAttributes()['contact_number'] ?? null),
                'avatar' => ($request->user()->getAttributes()['avatar'] ?? null),
                'role' => $request->user()->role?->value,
            ],
        ]);
    }

    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $changedFields = [];
        if (($data['name'] ?? $user->name) !== $user->name) {
            $changedFields[] = 'name';
        }
        $currentContact = ($user->getAttributes()['contact_number'] ?? null) ?: null;
        $nextContact = ($data['contact_number'] ?? '') !== '' ? $data['contact_number'] : null;
        if ($currentContact !== $nextContact) {
            $changedFields[] = 'contact_number';
        }

        if ($request->hasFile('avatar')) {
            $currentAvatar = ($user->getAttributes()['avatar'] ?? null) ?: null;
            if ($currentAvatar) {
                Storage::disk('local')->delete($currentAvatar);
                Storage::disk('public')->delete($currentAvatar);
            }
            $data['avatar'] = $request->file('avatar')->store('avatars', 'local');
            $changedFields[] = 'avatar';
        }

        $emailChanged = isset($data['email']) && strcasecmp($data['email'], $user->email) !== 0;
        if ($emailChanged) {
            $changedFields[] = 'email';
        }

        $user->fill($data);
        if ($emailChanged) {
            $user->email_verified_at = null;
            $user->email_verification_token = null;
            $user->email_verification_expires_at = null;
        }
        $user->save();

        if (! empty($changedFields)) {
            AuditLogger::log(
                'profile',
                'updated_profile',
                'Updated account profile ('.implode(', ', $changedFields).').',
                $user,
                ['changed_fields' => $changedFields, 'email_changed' => $emailChanged],
                $user
            );
        }

        if ($emailChanged) {
            try {
                $user->sendEmailVerificationNotification();
            } catch (Throwable $e) {
                Log::error('Re-verification email failed after email update: '.$e->getMessage());
            }

            return redirect()
                ->route('verification.notice')
                ->with('warning', 'Email updated. Please verify your new email address.');
        }

        return back()->with('success', 'Profile updated successfully.');
    }

    public function editPassword(): Response
    {
        return Inertia::render('settings/password');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', Password::min(8)->mixedCase()->numbers()->symbols(), 'confirmed'],
        ]);

        $user = $request->user();
        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        $request->session()->regenerate();
        $currentSessionId = $request->session()->getId();

        if (Schema::hasTable('sessions')) {
            DB::table('sessions')
                ->where('user_id', $user->id)
                ->where('id', '!=', $currentSessionId)
                ->delete();
        }

        AuditLogger::log(
            'profile',
            'changed_password',
            "{$user->name} ({$user->role->value}) changed own account password.",
            $user,
            ['role' => $user->role->value],
            $user
        );

        return back()->with('success', 'Password updated successfully.');
    }
}
