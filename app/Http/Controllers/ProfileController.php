<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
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

        if ($request->hasFile('avatar')) {
            if ($user->avatar) {
                Storage::disk('public')->delete($user->avatar);
            }
            $data['avatar'] = $request->file('avatar')->store('avatars', 'public');
        }

        $emailChanged = isset($data['email']) && strcasecmp($data['email'], $user->email) !== 0;

        $user->fill($data);
        if ($emailChanged) {
            $user->email_verified_at = null;
            $user->email_verification_token = null;
            $user->email_verification_expires_at = null;
        }
        $user->save();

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

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        return back()->with('success', 'Password updated successfully.');
    }
}
