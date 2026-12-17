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

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'can_access_pos' => ['boolean'],
            'can_release_free_supplies' => ['boolean'],
            'can_release_dept_requisitions' => ['boolean'],
            'can_encode_dept_requisitions' => ['boolean'],
            'can_stock_in' => ['boolean'],
        ];
    }
}
