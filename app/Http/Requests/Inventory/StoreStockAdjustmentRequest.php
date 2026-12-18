<?php

namespace App\Http\Requests\Inventory;

use App\Enums\AdjustmentType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStockAdjustmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user || ! $user->is_active) {
            return false;
        }

        if ($user->isHead()) {
            return true;
        }

        return $user->isStaff() && (bool) ($user->staffPermissions?->can_stock_in ?? false);
    }

    public function rules(): array
    {
        return [
            'product_id' => ['required', 'uuid', 'exists:products,id'],
            'adjustment_type' => ['required', Rule::enum(AdjustmentType::class)],
            'direction' => ['nullable', Rule::in(['in', 'out'])],
            'quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'reason' => ['required', 'string', 'min:5', 'max:500'],
        ];
    }
}
