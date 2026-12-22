<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class WorkspaceNotification extends Model
{
    use HasUuids;

    protected $fillable = [
        'user_id',
        'category',
        'tone',
        'icon',
        'title_key',
        'title_params',
        'body_key',
        'body_params',
        'href',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'title_params' => 'array',
            'body_params' => 'array',
            'read_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
