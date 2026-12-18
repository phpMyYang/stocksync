<?php

namespace App\Http\Requests\Pos;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class VoidPosSaleRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user || ! $user->is_active) {
            return false;
        }

        return $user->isStaff() && (bool) ($user->staffPermissions?->can_access_pos ?? false);
    }

    public function rules(): array
    {
        return [
            'mode' => ['required', Rule::in(['pin', 'request'])],
            'reason' => ['required', 'string', 'min:5', 'max:500'],
            'head_id' => ['required_if:mode,pin', 'nullable', 'uuid', 'exists:users,id'],
            'override_pin' => ['required_if:mode,pin', 'nullable', 'digits:6'],
        ];
    }
}
