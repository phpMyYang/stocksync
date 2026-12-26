<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSystemSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $email = trim((string) $this->input('school_email', ''));
        $mobile = trim((string) $this->input('school_mobile', ''));
        $telephone = trim((string) $this->input('school_telephone', ''));

        $this->merge([
            'school_name' => trim((string) $this->input('school_name', '')),
            'school_email' => $email !== '' ? strtolower($email) : null,
            'school_mobile' => $mobile !== '' ? $mobile : null,
            'school_telephone' => $telephone !== '' ? $telephone : null,
        ]);
    }

    public function rules(): array
    {
        return [
            'school_name' => ['required', 'string', 'max:150'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
            'school_logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'school_address' => ['nullable', 'string', 'max:255'],
            'school_mobile' => ['nullable', 'string', 'max:50', 'regex:/^[0-9+\-\s()]+$/'],
            'school_telephone' => ['nullable', 'string', 'max:50', 'regex:/^[0-9+\-\s()]+$/'],
            'school_email' => ['nullable', 'email', 'max:120'],
            'social_facebook' => ['nullable', 'url:http,https', 'max:255'],
            'social_instagram' => ['nullable', 'url:http,https', 'max:255'],
            'social_whatsapp' => ['nullable', 'url:http,https', 'max:255'],
            'portal_turnstile_enabled' => ['required', 'boolean'],
            'single_session_enabled' => ['sometimes', 'boolean'],
            'portal_max_pin_attempts' => ['required', 'integer', 'min:3', 'max:20'],
            'portal_lockout_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'portal_pin_expiry_days' => ['required', 'integer', 'min:7', 'max:365'],
            'recycle_bin_retention_days' => ['required', 'integer', 'min:1', 'max:365'],
        ];
    }

    public function messages(): array
    {
        return [
            'school_mobile.regex' => 'School mobile number may only contain digits, spaces, +, -, and parentheses.',
            'school_telephone.regex' => 'School telephone number may only contain digits, spaces, +, -, and parentheses.',
        ];
    }
}
