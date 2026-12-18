<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreCoreAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manageCoreAccounts', User::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'role' => ['required', Rule::in([UserRole::ADMIN->value, UserRole::HEAD->value])],
            'password' => ['required', 'confirmed', Password::defaults()],
            'override_pin' => ['nullable', 'digits:6'],
        ];
    }
}
