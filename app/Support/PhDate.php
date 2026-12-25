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

    /**
     * SARGable [startOfDay, endOfDay] window for today (index-friendly replacement for whereDate).
     *
     * @return array{0: Carbon, 1: Carbon}
     */
    public static function todayRange(): array
    {
        $now = now();

        return [$now->copy()->startOfDay(), $now->copy()->endOfDay()];
    }

    public static function dayStart(?string $date): ?Carbon
    {
        $trimmed = trim((string) $date);
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            return null;
        }

        try {
            return Carbon::createFromFormat('Y-m-d', $trimmed)?->startOfDay();
        } catch (Throwable) {
            return null;
        }
    }

    public static function dayEnd(?string $date): ?Carbon
    {
        $trimmed = trim((string) $date);
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            return null;
        }

        try {
            return Carbon::createFromFormat('Y-m-d', $trimmed)?->endOfDay();
        } catch (Throwable) {
            return null;
        }
    }
}
