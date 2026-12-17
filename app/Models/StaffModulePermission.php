<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class StaffModulePermission extends Model
{
    use HasUuids, SoftDeletes;

    protected $fillable = [
        'user_id',
        'can_access_pos',
        'can_release_free_supplies',
        'can_release_dept_requisitions',
        'can_encode_dept_requisitions',
        'can_stock_in',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'can_access_pos' => 'boolean',
            'can_release_free_supplies' => 'boolean',
            'can_release_dept_requisitions' => 'boolean',
            'can_encode_dept_requisitions' => 'boolean',
            'can_stock_in' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}
