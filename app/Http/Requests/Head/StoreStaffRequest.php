<?php

namespace App\Http\Requests\Head;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class StoreStaffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('manageStaff', User::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $contact = trim((string) $this->input('contact_number', ''));

        $this->merge([
            'name' => trim((string) $this->input('name', '')),
            'email' => strtolower(trim((string) $this->input('email', ''))),
            'contact_number' => $contact !== '' ? $contact : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'contact_number' => ['nullable', 'string', 'max:30', 'regex:/^[0-9+\-\s()]+$/'],
            'password' => ['required', 'string', 'max:255', 'confirmed', Password::min(8)->mixedCase()->numbers()->symbols()],
            'can_access_pos' => ['boolean'],
            'can_release_free_supplies' => ['boolean'],
            'can_release_dept_requisitions' => ['boolean'],
            'can_encode_dept_requisitions' => ['boolean'],
            'can_stock_in' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'contact_number.regex' => 'Contact number may only contain digits, spaces, +, -, and parentheses.',
        ];
    }
}
