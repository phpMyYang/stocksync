<?php

namespace App\Http\Requests\Head;

use Illuminate\Foundation\Http\FormRequest;

class UpdateStaffPermissionsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('updateStaff', $this->route('staff')) ?? false;
    }

    public function rules(): array
    {
        return [
            'can_access_pos' => ['required', 'boolean'],
            'can_release_free_supplies' => ['required', 'boolean'],
            'can_release_dept_requisitions' => ['required', 'boolean'],
            'can_encode_dept_requisitions' => ['required', 'boolean'],
            'can_stock_in' => ['required', 'boolean'],
        ];
    }
}
