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

    public function rules(): array
    {
        return [
            'campaign_id' => ['required', 'uuid', 'exists:free_supply_campaigns,id'],
            'student_id' => ['required', 'uuid', 'exists:students,id'],
            'remarks' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'uuid', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:0', 'max:100'],
        ];
    }
}
