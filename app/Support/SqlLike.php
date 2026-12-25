<?php

namespace App\Support;

final class SqlLike
{
    public static function escape(string $value): string
    {
        return addcslashes($value, '%_\\');
    }

    public static function contains(?string $value): ?string
    {
        $trimmed = trim((string) $value);

        return $trimmed === '' ? null : '%'.self::escape($trimmed).'%';
    }
}
