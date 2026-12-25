<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;

class SchoolYear extends Model
{
    use HasUuids, SoftDeletes;

    public const ACTIVE_CACHE_KEY = 'stocksync:active_school_year';

    protected $fillable = [
        'name',
        'starts_at',
        'ends_at',
        'is_active',
        'is_archived',
    ];

    protected function casts(): array
    {
        return [
            'starts_at' => 'date',
            'ends_at' => 'date',
            'is_active' => 'boolean',
            'is_archived' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        $flush = static fn () => self::flushActiveCache();
        static::saved($flush);
        static::deleted($flush);
        static::restored($flush);
    }

    public static function flushActiveCache(): void
    {
        Cache::forget(self::ACTIVE_CACHE_KEY);
    }

    public static function active(): ?self
    {
        $cached = Cache::remember(self::ACTIVE_CACHE_KEY, now()->addMinutes(10), static function (): array|false {
            try {
                $sy = self::query()->where('is_active', true)->first();

                return $sy ? $sy->getAttributes() : false;
            } catch (QueryException) {
                return false;
            }
        });

        if ($cached === false) {
            return null;
        }

        $instance = new self;
        $instance->setRawAttributes($cached, true);
        $instance->exists = true;

        return $instance;
    }

    public static function activeId(): ?string
    {
        return self::active()?->id;
    }

    public function students(): HasMany
    {
        return $this->hasMany(Student::class);
    }

    public function campaigns(): HasMany
    {
        return $this->hasMany(FreeSupplyCampaign::class);
    }

    public function posShifts(): HasMany
    {
        return $this->hasMany(PosShift::class);
    }

    public function requisitions(): HasMany
    {
        return $this->hasMany(Requisition::class);
    }
}
