<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class FreeSupplyCampaignItem extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'campaign_id',
        'product_id',
        'quantity_per_student',
    ];

    protected function casts(): array
    {
        return [
            'quantity_per_student' => 'integer',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(FreeSupplyCampaign::class, 'campaign_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
