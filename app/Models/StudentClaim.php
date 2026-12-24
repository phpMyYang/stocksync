<?php

namespace App\Models;

use App\Enums\ClaimStatus;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class StudentClaim extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'reference_number',
        'campaign_id',
        'student_id',
        'school_year_id',
        'status',
        'released_by',
        'claimed_at',
        'received_by_name',
        'signature_path',
        'remarks',
    ];

    protected function casts(): array
    {
        return [
            'status' => ClaimStatus::class,
            'claimed_at' => 'datetime',
        ];
    }

    public function campaign(): BelongsTo
    {
        return $this->belongsTo(FreeSupplyCampaign::class, 'campaign_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function schoolYear(): BelongsTo
    {
        return $this->belongsTo(SchoolYear::class);
    }

    public function releaser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'released_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(StudentClaimItem::class);
    }
}
