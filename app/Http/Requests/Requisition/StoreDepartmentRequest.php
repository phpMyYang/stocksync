<?php

namespace App\Http\Requests\Requisition;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isHead() ?? false;
    }

    public function rules(): array
    {
        $deptId = $this->route('department')?->id;

        return [
            'name' => ['required', 'string', 'max:150', Rule::unique('departments', 'name')->ignore($deptId)],
            'code' => ['required', 'string', 'max:30', Rule::unique('departments', 'code')->ignore($deptId)],
            'contact_person' => ['nullable', 'string', 'max:120'],
            'monthly_quota' => ['nullable', 'numeric', 'min:0', 'max:10000000'],
            'custom_pin' => ['nullable', 'digits:6'],
            'is_active' => ['boolean'],
        ];
    }
}
