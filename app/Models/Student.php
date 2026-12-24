<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Student extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'school_year_id',
        'student_number',
        'lrn',
        'first_name',
        'last_name',
        'middle_name',
        'suffix',
        'grade_level',
        'strand',
        'section',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function schoolYear(): BelongsTo
    {
        return $this->belongsTo(SchoolYear::class);
    }

    public function claims(): HasMany
    {
        return $this->hasMany(StudentClaim::class);
    }

    public function getFullNameAttribute(): string
    {
        $attrs = $this->getAttributes();
        $parts = array_filter([
            $attrs['first_name'] ?? null,
            $attrs['middle_name'] ?? null,
            $attrs['last_name'] ?? null,
            $attrs['suffix'] ?? null,
        ], fn ($v) => $v !== null && trim((string) $v) !== '');

        return implode(' ', $parts);
    }
}
