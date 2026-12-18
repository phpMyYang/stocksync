<?php

namespace App\Http\Requests\Requisition;

use App\Rules\Turnstile;
use App\Services\Requisition\DepartmentPinService;
use Illuminate\Foundation\Http\FormRequest;

class StorePublicRequisitionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $turnstileEnabled = app(DepartmentPinService::class)->policy()['turnstile_enabled'];

        $rules = [
            'department_id' => ['required', 'uuid', 'exists:departments,id'],
            'access_pin' => ['required', 'digits:6'],
            'requester_name' => ['required', 'string', 'min:2', 'max:150'],
            'purpose' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:30'],
            'items.*.product_id' => ['required', 'uuid', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:500'],
        ];

        if ($turnstileEnabled) {
            $rules['cf_turnstile_response'] = [new Turnstile];
        }

        return $rules;
    }
}
