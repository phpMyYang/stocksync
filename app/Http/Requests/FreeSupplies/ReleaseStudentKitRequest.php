<?php

namespace App\Http\Requests\FreeSupplies;

use Illuminate\Foundation\Http\FormRequest;

class ReleaseStudentKitRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user || ! $user->is_active) {
            return false;
        }

        return $user->isStaff() && (bool) ($user->staffPermissions?->can_release_free_supplies ?? false);
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'received_by_name' => trim((string) $this->input('received_by_name', '')),
        ]);
    }

    public function rules(): array
    {
        return [
            'campaign_id' => ['required', 'uuid', 'exists:free_supply_campaigns,id'],
            'student_id' => ['required', 'uuid', 'exists:students,id'],
            'received_by_name' => ['required', 'string', 'min:2', 'max:150'],
            'signature_data' => ['required', 'string'],
            'remarks' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'uuid', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:0', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'received_by_name.required' => 'Please enter the name of the student or guardian receiving the kit.',
            'signature_data.required' => 'Please capture the student or guardian digital signature before releasing.',
        ];
    }
}
