<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class RequisitionItem extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'requisition_id',
        'product_id',
        'requested_qty',
        'approved_qty',
        'released_qty',
    ];

    protected function casts(): array
    {
        return [
            'requested_qty' => 'integer',
            'approved_qty' => 'integer',
            'released_qty' => 'integer',
        ];
    }

    public function requisition(): BelongsTo
    {
        return $this->belongsTo(Requisition::class);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
