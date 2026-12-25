<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Cache;

class SystemSetting extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'key',
        'value',
        'group',
        'type',
        'updated_by',
    ];

    protected static function booted(): void
    {
        $flush = static fn () => Cache::forget('stocksync:branding');
        static::saved($flush);
        static::deleted($flush);
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
