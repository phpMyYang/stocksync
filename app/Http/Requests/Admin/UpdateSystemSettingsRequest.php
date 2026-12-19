<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSystemSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    public function rules(): array
    {
        return [
            'school_name' => ['required', 'string', 'max:150'],
            'receipt_header' => ['nullable', 'string', 'max:255'],
            'receipt_footer' => ['nullable', 'string', 'max:255'],
            'school_logo' => ['nullable', 'image', 'max:2048'],
            'school_address' => ['nullable', 'string', 'max:255'],
            'school_mobile' => ['nullable', 'string', 'max:50'],
            'school_telephone' => ['nullable', 'string', 'max:50'],
            'school_email' => ['nullable', 'email', 'max:120'],
            'social_facebook' => ['nullable', 'url', 'max:255'],
            'social_instagram' => ['nullable', 'url', 'max:255'],
            'social_whatsapp' => ['nullable', 'url', 'max:255'],
            'portal_turnstile_enabled' => ['required', 'boolean'],
            'portal_max_pin_attempts' => ['required', 'integer', 'min:3', 'max:20'],
            'portal_lockout_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'portal_pin_expiry_days' => ['required', 'integer', 'min:7', 'max:365'],
            'recycle_bin_retention_days' => ['required', 'integer', 'min:1', 'max:365'],
        ];
    }
}
