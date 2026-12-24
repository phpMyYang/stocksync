<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class FreeSupplyCampaign extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'school_year_id',
        'name',
        'description',
        'target_grade_level',
        'target_section',
        'starts_at',
        'ends_at',
        'is_active',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'date',
            'ends_at' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function schoolYear(): BelongsTo
    {
        return $this->belongsTo(SchoolYear::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(FreeSupplyCampaignItem::class, 'campaign_id');
    }

    public function claims(): HasMany
    {
        return $this->hasMany(StudentClaim::class, 'campaign_id');
    }

    public function scheduleStatus(): string
    {
        $today = now()->startOfDay();

        if ($this->starts_at && $today->lt($this->starts_at->copy()->startOfDay())) {
            return 'upcoming';
        }

        if ($this->ends_at && $today->gt($this->ends_at->copy()->endOfDay())) {
            return 'ended';
        }

        return 'open';
    }

    public function isWithinScheduleWindow(): bool
    {
        return $this->scheduleStatus() === 'open';
    }
}
