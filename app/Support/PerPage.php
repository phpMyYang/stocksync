<?php

namespace App\Support;

use Illuminate\Http\Request;

class PerPage
{
    /**
     * Safely resolve a requested page size against an allowlist.
     *
     * @param  array<int, int>  $allowed
     */
    public static function resolve(
        Request $request,
        int $default = 10,
        string $param = 'per_page',
        array $allowed = [10, 15, 25, 50]
    ): int {
        $requested = $request->integer($param, $default);

        return in_array($requested, $allowed, true) ? $requested : $default;
    }
}
