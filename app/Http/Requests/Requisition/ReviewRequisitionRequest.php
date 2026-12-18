<?php

namespace App\Http\Requests\Requisition;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewRequisitionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isHead() ?? false;
    }

    public function rules(): array
    {
        return [
            'decision' => ['required', Rule::in(['approve', 'reject', 'ready_for_pickup'])],
            'mark_ready' => ['boolean'],
            'review_remarks' => ['nullable', 'string', 'max:500'],
            'items' => ['nullable', 'array'],
            'items.*.id' => ['required_with:items', 'uuid'],
            'items.*.approved_qty' => ['required_with:items', 'integer', 'min:0', 'max:1000'],
        ];
    }
}
