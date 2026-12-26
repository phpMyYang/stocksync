<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Cache;

class SystemSetting extends Model
{
    use HasUuids, SoftDeletes;

    public const BRANDING_CACHE_KEY = 'stocksync:branding';

    public const MAINTENANCE_CACHE_KEY = 'stocksync:maintenance';

    public const SINGLE_SESSION_CACHE_KEY = 'stocksync:single_session';

    public const DEFAULT_MAINTENANCE_MESSAGE = 'StockSync is currently under scheduled maintenance. Please try again later.';

    protected $fillable = [
        'key',
        'value',
        'group',
        'type',
        'updated_by',
    ];

    protected static function booted(): void
    {
        $flush = static fn () => self::flushCache();
        static::saved($flush);
        static::deleted($flush);
        static::restored($flush);
    }

    public static function flushCache(): void
    {
        Cache::forget(self::BRANDING_CACHE_KEY);
        Cache::forget(self::MAINTENANCE_CACHE_KEY);
        Cache::forget(self::SINGLE_SESSION_CACHE_KEY);
    }

    /**
     * @return array{school_name: string, school_logo: ?string}
     */
    public static function branding(): array
    {
        return Cache::remember(self::BRANDING_CACHE_KEY, now()->addMinutes(10), static function (): array {
            try {
                $settings = self::query()
                    ->whereIn('key', ['school_name', 'school_logo'])
                    ->pluck('value', 'key');

                return [
                    'school_name' => $settings->get('school_name') ?: 'StockSync Academy',
                    'school_logo' => $settings->get('school_logo') ?: null,
                ];
            } catch (QueryException) {
                return ['school_name' => 'StockSync Academy', 'school_logo' => null];
            }
        });
    }

    /**
     * @return array{enabled: bool, message: string}
     */
    public static function maintenanceState(): array
    {
        return Cache::remember(self::MAINTENANCE_CACHE_KEY, now()->addMinutes(5), static function (): array {
            try {
                $settings = self::query()
                    ->whereIn('key', ['maintenance_mode_enabled', 'maintenance_mode_message'])
                    ->pluck('value', 'key');

                return [
                    'enabled' => ($settings->get('maintenance_mode_enabled') ?? '0') === '1',
                    'message' => ($settings->get('maintenance_mode_message') ?: self::DEFAULT_MAINTENANCE_MESSAGE),
                ];
            } catch (QueryException) {
                return [
                    'enabled' => false,
                    'message' => self::DEFAULT_MAINTENANCE_MESSAGE,
                ];
            }
        });
    }

    public static function singleSessionEnabled(): bool
    {
        return Cache::remember(self::SINGLE_SESSION_CACHE_KEY, now()->addMinutes(10), static function (): bool {
            try {
                $value = self::query()
                    ->where('key', 'single_session_enabled')
                    ->value('value');

                return ($value ?? '1') === '1';
            } catch (QueryException) {
                return true;
            }
        });
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
