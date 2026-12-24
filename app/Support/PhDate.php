<?php

namespace App\Support;

use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Throwable;

final class PhDate
{
    public const TIMEZONE = 'Asia/Manila';

    public const TZ_LABEL = 'PST';

    public static function parse(mixed $value): ?Carbon
    {
        if ($value === null || $value === '') {
            return null;
        }

        try {
            if ($value instanceof CarbonInterface) {
                return Carbon::instance($value)->setTimezone(self::TIMEZONE);
            }

            if (is_int($value) || (is_string($value) && ctype_digit($value))) {
                return Carbon::createFromTimestamp((int) $value, self::TIMEZONE);
            }

            $raw = trim((string) $value);
            if ($raw === '') {
                return null;
            }

            // If string already has explicit TZ offset/Z, parse then convert to Asia/Manila
            if (preg_match('/(Z|[+-]\d{2}:?\d{2})$/i', $raw)) {
                return Carbon::parse($raw)->setTimezone(self::TIMEZONE);
            }

            return Carbon::parse($raw, self::TIMEZONE)->setTimezone(self::TIMEZONE);
        } catch (Throwable) {
            return null;
        }
    }

    public static function dateTime(mixed $value, bool $withSeconds = false, bool $withTz = false): ?string
    {
        $carbon = self::parse($value);
        if (! $carbon) {
            return null;
        }

        $format = $withSeconds ? 'M d, Y g:i:s A' : 'M d, Y g:i A';

        return $carbon->format($format).($withTz ? ' '.self::TZ_LABEL : '');
    }

    public static function date(mixed $value): ?string
    {
        $carbon = self::parse($value);

        return $carbon?->format('M d, Y');
    }

    public static function time(mixed $value, bool $withSeconds = false, bool $withTz = false): ?string
    {
        $carbon = self::parse($value);
        if (! $carbon) {
            return null;
        }

        $format = $withSeconds ? 'g:i:s A' : 'g:i A';

        return $carbon->format($format).($withTz ? ' '.self::TZ_LABEL : '');
    }

    public static function nowDateTime(bool $withSeconds = true, bool $withTz = false): string
    {
        return self::dateTime(now(self::TIMEZONE), $withSeconds, $withTz) ?? '';
    }
}
