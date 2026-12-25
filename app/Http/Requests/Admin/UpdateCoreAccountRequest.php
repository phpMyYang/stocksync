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

    protected function prepareForValidation(): void
    {
        $role = trim((string) $this->input('role', ''));
        $contact = trim((string) $this->input('contact_number', ''));
        $pin = trim((string) $this->input('override_pin', ''));

        $this->merge([
            'name' => trim((string) $this->input('name', '')),
            'email' => strtolower(trim((string) $this->input('email', ''))),
            'contact_number' => $contact !== '' ? $contact : null,
            'role' => $role,
            'override_pin' => $role === UserRole::HEAD->value && $pin !== '' ? $pin : null,
        ]);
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
            'contact_number' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'role' => ['required', Rule::in([UserRole::ADMIN->value, UserRole::HEAD->value])],
            'override_pin' => ['nullable', 'digits:6'],
        ];
    }

    public function messages(): array
    {
        return [
            'contact_number.regex' => 'Contact number may only contain digits, spaces, +, -, and parentheses.',
        ];
    }
}
