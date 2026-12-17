<?php

namespace App\Models;

use App\Enums\AdjustmentStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PosVoidRequest extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'pos_sale_id',
        'requested_by',
        'approved_by',
        'reason',
        'status',
        'approved_at',
    ];

    protected function casts(): array
    {
        return [
            'status' => AdjustmentStatus::class,
            'approved_at' => 'datetime',
        ];
    }

    public function sale(): BelongsTo
    {
        return $this->belongsTo(PosSale::class, 'pos_sale_id');
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
