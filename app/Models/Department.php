<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'name',
        'code',
        'contact_person',
        'monthly_quota',
        'access_pin_hash',
        'pin_expires_at',
        'failed_pin_attempts',
        'pin_locked_until',
        'is_active',
    ];

    protected $hidden = [
        'access_pin_hash',
    ];

    protected function casts(): array
    {
        return [
            'monthly_quota' => 'decimal:2',
            'pin_expires_at' => 'datetime',
            'pin_locked_until' => 'datetime',
            'failed_pin_attempts' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    public function requisitions(): HasMany
    {
        return $this->hasMany(Requisition::class);
    }
}
