<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class StudentClaimItem extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'student_claim_id',
        'product_id',
        'required_qty',
        'claimed_qty',
        'released_by',
        'last_released_at',
    ];

    protected function casts(): array
    {
        return [
            'required_qty' => 'integer',
            'claimed_qty' => 'integer',
            'last_released_at' => 'datetime',
        ];
    }

    public function claim(): BelongsTo
    {
        return $this->belongsTo(StudentClaim::class, 'student_claim_id');
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function releaser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'released_by');
    }
}
