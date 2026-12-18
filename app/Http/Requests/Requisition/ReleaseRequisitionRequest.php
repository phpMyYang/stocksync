<?php

namespace App\Http\Requests\Requisition;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReleaseRequisitionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user || ! $user->is_active) {
            return false;
        }

        return $user->isStaff() && (bool) ($user->staffPermissions?->can_release_dept_requisitions ?? false);
    }

    public function rules(): array
    {
        return [
            'received_by_name' => ['required', 'string', 'min:2', 'max:150'],
            'verification_method' => ['required', Rule::in(['pin', 'signature'])],
            'access_pin' => ['required_if:verification_method,pin', 'nullable', 'digits:6'],
            'signature_data' => ['required_if:verification_method,signature', 'nullable', 'string'],
        ];
    }
}
