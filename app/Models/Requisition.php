<?php

namespace App\Models;

use App\Enums\RequisitionStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Requisition extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'reference_number',
        'department_id',
        'school_year_id',
        'requester_name',
        'purpose',
        'status',
        'encoded_by',
        'reviewed_by',
        'reviewed_at',
        'review_remarks',
        'released_by',
        'released_at',
        'received_by_name',
        'signature_path',
        'pickup_verified_via',
    ];

    protected function casts(): array
    {
        return [
            'status' => RequisitionStatus::class,
            'reviewed_at' => 'datetime',
            'released_at' => 'datetime',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function schoolYear(): BelongsTo
    {
        return $this->belongsTo(SchoolYear::class);
    }

    public function encoder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'encoded_by');
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function releaser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'released_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(RequisitionItem::class);
    }
}
