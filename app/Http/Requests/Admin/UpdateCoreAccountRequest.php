<?php

namespace App\Http\Requests\Admin;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCoreAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manageCoreAccounts', User::class) ?? false;
    }

    public function rules(): array
    {
        $accountId = $this->route('account')?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($accountId),
            ],
            'contact_number' => ['nullable', 'string', 'max:30'],
            'role' => ['required', Rule::in([UserRole::ADMIN->value, UserRole::HEAD->value])],
            'override_pin' => ['nullable', 'digits:6'],
        ];
    }
}
