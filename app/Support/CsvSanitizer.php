<?php

namespace App\Support;

final class CsvSanitizer
{
    public const UTF8_BOM = "\xEF\xBB\xBF";

    /**
     * Neutralize spreadsheet formula injection (CSV Injection / CWE-1236)
     * across Microsoft Excel, Google Sheets, and LibreOffice Calc.
     */
    public static function sanitizeCell(mixed $value, bool $allowNegativeNumbers = true): string
    {
        if ($value === null) {
            return '';
        }

        if (is_bool($value)) {
            return $value ? 'true' : 'false';
        }

        $str = (string) $value;
        if ($str === '') {
            return '';
        }

        // Preserve standalone "-" placeholder and plain numeric negatives (-5, -12.50)
        if ($allowNegativeNumbers && ($str === '-' || preg_match('/^-\d+(\.\d+)?$/', $str) === 1)) {
            return $str;
        }

        // Neutralize direct leading formula / control characters
        if (preg_match('/^[=+\-@\t\r\n]/', $str) === 1) {
            return "'".$str;
        }

        // Neutralize leading whitespace or control characters masking a formula trigger (e.g. " =CMD")
        $trimmedLeft = preg_replace('/^[\s\x00-\x1F]+/u', '', $str) ?? ltrim($str);
        if ($trimmedLeft !== '' && preg_match('/^[=+\-@]/', $trimmedLeft) === 1) {
            return "'".$str;
        }

        return $str;
    }

    /**
     * Sanitize every cell in a CSV row.
     *
     * @param  array<int|string, mixed>  $row
     * @return array<int|string, string>
     */
    public static function sanitizeRow(array $row, bool $allowNegativeNumbers = true): array
    {
        return array_map(
            static fn (mixed $cell): string => self::sanitizeCell($cell, $allowNegativeNumbers),
            $row
        );
    }

    /**
     * Write UTF-8 BOM so Excel renders ₱ and Filipino characters (Ñ/ñ) cleanly.
     *
     * @param  resource  $stream
     */
    public static function writeBom($stream): void
    {
        fwrite($stream, self::UTF8_BOM);
    }

    /**
     * Write a sanitized RFC 4180 CSV row to a stream.
     *
     * @param  resource  $stream
     * @param  array<int|string, mixed>  $row
     */
    public static function putRow($stream, array $row, bool $allowNegativeNumbers = true): int|false
    {
        return fputcsv($stream, self::sanitizeRow($row, $allowNegativeNumbers), ',', '"', '');
    }
}
