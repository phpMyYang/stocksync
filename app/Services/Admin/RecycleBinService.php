<?php

namespace App\Services\Admin;

use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\Supplier;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\Storage;

class RecycleBinService
{
    public const MODELS = [
        'user' => ['class' => User::class, 'label' => 'User', 'name_col' => 'name'],
        'school_year' => ['class' => SchoolYear::class, 'label' => 'School Year', 'name_col' => 'name'],
        'category' => ['class' => Category::class, 'label' => 'Category', 'name_col' => 'name'],
        'supplier' => ['class' => Supplier::class, 'label' => 'Supplier', 'name_col' => 'name'],
        'product' => ['class' => Product::class, 'label' => 'Product', 'name_col' => 'name'],
        'department' => ['class' => Department::class, 'label' => 'Department', 'name_col' => 'name'],
        'student' => ['class' => Student::class, 'label' => 'Student', 'name_col' => 'student_number'],
        'campaign' => ['class' => FreeSupplyCampaign::class, 'label' => 'Free Supply Campaign', 'name_col' => 'name'],
    ];

    public function retentionDays(): int
    {
        return max(1, (int) (SystemSetting::where('key', 'recycle_bin_retention_days')->value('value') ?? 30));
    }

    public function listTrashed(?string $typeFilter = null, ?string $search = null): array
    {
        return $this->listTrashedWithMeta($typeFilter, $search)['items'];
    }

    /**
     * @return array{items: array<int, array<string, mixed>>, total_count: int, is_capped: bool}
     */
    public function listTrashedWithMeta(?string $typeFilter = null, ?string $search = null): array
    {
        $retentionDays = $this->retentionDays();
        $cleanSearch = trim((string) $search);
        $like = $cleanSearch !== '' ? '%'.addcslashes($cleanSearch, '%_\\').'%' : null;

        $items = [];
        $totalCount = 0;

        foreach (self::MODELS as $type => $meta) {
            if ($typeFilter && $typeFilter !== 'all' && $typeFilter !== $type) {
                continue;
            }

            $class = $meta['class'];
            $query = $class::onlyTrashed();

            if ($like !== null) {
                $query->where(function ($sub) use ($type, $meta, $like) {
                    $sub->where('id', 'like', $like)
                        ->orWhere($meta['name_col'], 'like', $like);

                    if ($type === 'student') {
                        $sub->orWhere('first_name', 'like', $like)
                            ->orWhere('last_name', 'like', $like);
                    } elseif ($type === 'product') {
                        $sub->orWhere('sku', 'like', $like);
                    } elseif ($type === 'user') {
                        $sub->orWhere('email', 'like', $like);
                    } elseif ($type === 'department') {
                        $sub->orWhere('code', 'like', $like);
                    }
                });
            }

            $totalCount += (clone $query)->count();
            $records = $query->latest('deleted_at')->limit(100)->get();

            foreach ($records as $record) {
                $display = match ($type) {
                    'student' => trim("{$record->student_number} — {$record->first_name} {$record->last_name}"),
                    'product' => trim("{$record->sku} — {$record->name}"),
                    'user' => trim("{$record->name} ({$record->email})"),
                    default => (string) ($record->{$meta['name_col']} ?? $record->id),
                };

                $purgeAt = $record->deleted_at?->copy()->addDays($retentionDays);

                $items[] = [
                    'id' => $record->id,
                    'type' => $type,
                    'type_label' => $meta['label'],
                    'display_name' => $display,
                    'deleted_at' => $record->deleted_at?->format('Y-m-d H:i:s'),
                    'purge_at' => $purgeAt?->format('Y-m-d'),
                ];
            }
        }

        usort($items, fn ($a, $b) => strcmp((string) $b['deleted_at'], (string) $a['deleted_at']));

        return [
            'items' => $items,
            'total_count' => $totalCount,
            'is_capped' => $totalCount > count($items),
        ];
    }

    public function describeRecord(string $type, Model $record): string
    {
        $nameCol = self::MODELS[$type]['name_col'] ?? 'name';

        return match ($type) {
            'student' => trim("{$record->student_number} — {$record->first_name} {$record->last_name}"),
            'product' => trim("{$record->sku} — {$record->name}"),
            'user' => trim("{$record->name} ({$record->email})"),
            default => (string) ($record->{$nameCol} ?? $type),
        };
    }

    public function findTrashed(string $type, string $id): Model
    {
        if (! isset(self::MODELS[$type])) {
            abort(404, 'Unsupported recycle bin resource type.');
        }

        $class = self::MODELS[$type]['class'];

        return $class::onlyTrashed()->findOrFail($id);
    }

    public function safeForceDelete(Model $record): bool
    {
        $productImage = $record instanceof Product ? $record->image_path : null;
        $userAvatar = $record instanceof User ? ($record->getAttributes()['avatar'] ?? null) : null;

        try {
            $record->forceDelete();

            if (is_string($productImage) && $productImage !== '') {
                Storage::disk('public')->delete($productImage);
            }

            if (is_string($userAvatar) && $userAvatar !== '') {
                Storage::disk('local')->delete($userAvatar);
                Storage::disk('public')->delete($userAvatar);
            }

            return true;
        } catch (QueryException) {
            return false;
        }
    }

    public function purgeExpired(): int
    {
        return $this->purgeExpiredDetailed()['purged'];
    }

    /**
     * @return array{purged: int, skipped: int}
     */
    public function purgeExpiredDetailed(): array
    {
        $cutoff = now()->subDays($this->retentionDays());
        $purged = 0;
        $skipped = 0;

        foreach (self::MODELS as $meta) {
            $class = $meta['class'];
            $class::onlyTrashed()
                ->where('deleted_at', '<=', $cutoff)
                ->chunkById(200, function ($expired) use (&$purged, &$skipped): void {
                    foreach ($expired as $record) {
                        if ($this->safeForceDelete($record)) {
                            $purged++;
                        } else {
                            $skipped++;
                        }
                    }
                });
        }

        return [
            'purged' => $purged,
            'skipped' => $skipped,
        ];
    }
}
