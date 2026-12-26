<?php

namespace App\Http\Controllers\Head;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\AuditLogger;
use App\Support\CsvSanitizer;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ActivityLogController extends Controller
{
    /**
     * System/Admin-only modules strictly excluded from Operations Head view.
     */
    private const ADMIN_ONLY_MODULES = [
        'admin',
        'accounts',
        'core_accounts',
        'backups',
        'database_backup',
        'recycle_bin',
        'settings',
        'system_settings',
        'school_years',
        'system',
        'system_maintenance',
        'audit_logs',
    ];

    /**
     * Internal/forensic property keys never exposed in Operations Head view.
     */
    private const HIDDEN_PROPERTY_KEYS = [
        'ip',
        'ip_address',
        'user_agent',
        'id',
        'uuid',
        'token',
        'password',
        'override_pin',
        'access_pin',
    ];

    public function index(Request $request): Response
    {
        $filters = $this->extractFilters($request);

        $logs = $this->filteredQuery($filters)
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString()
            ->through(fn (ActivityLog $log) => $this->presentOperationalLog($log));

        $modules = $this->scopedBaseQuery()
            ->distinct()
            ->orderBy('module')
            ->pluck('module');

        $actors = User::withTrashed()
            ->whereIn('role', [UserRole::HEAD->value, UserRole::STAFF->value])
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role'])
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role?->value ?? (string) $u->role,
            ]);

        return Inertia::render('head/activity-logs/index', [
            'logs' => $logs,
            'modules' => $modules,
            'actors' => $actors,
            'filters' => $filters,
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $filters = $this->extractFilters($request);
        $query = $this->filteredQuery($filters)->latest();

        AuditLogger::log(
            'reports',
            'exported_activity_logs_csv',
            'Exported filtered operational activity logs to CSV.',
            null,
            array_filter($filters, fn ($v) => $v !== '')
        );

        $filename = 'stocksync_operational_activity_logs_'.now()->format('Ymd_His').'.csv';

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            CsvSanitizer::writeBom($out);
            CsvSanitizer::putRow($out, [
                'Timestamp',
                'Actor Name',
                'Actor Email',
                'Role',
                'Module',
                'Action',
                'Target',
                'Description',
                'Operational Details',
            ]);

            $query->limit(10000)->chunk(500, function ($chunk) use ($out) {
                foreach ($chunk as $log) {
                    $details = $this->sanitizeDetails($log->properties);
                    $summary = collect($details)
                        ->map(fn (array $row) => "{$row['label']}: {$row['value']}")
                        ->implode(' | ');

                    CsvSanitizer::putRow($out, [
                        PhDate::dateTime($log->created_at, withSeconds: true),
                        $log->user?->name ?? 'Public Portal',
                        $log->user?->email ?? '-',
                        $log->user?->role?->value ?? 'portal',
                        (string) $log->module,
                        (string) $log->action,
                        $this->humanizeTargetType($log->auditable_type) ?? '-',
                        (string) $log->description,
                        $summary,
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function presentOperationalLog(ActivityLog $log): array
    {
        return [
            'id' => $log->id,
            'created_at' => $log->created_at?->toISOString(),
            'module' => $log->module,
            'action' => $log->action,
            'description' => $log->description,
            'target_type' => $this->humanizeTargetType($log->auditable_type),
            'user' => $log->user ? [
                'name' => $log->user->name,
                'email' => $log->user->email,
                'role' => $log->user->role?->value ?? (string) $log->user->role,
            ] : null,
            'details' => $this->sanitizeDetails($log->properties),
        ];
    }

    private function humanizeTargetType(?string $auditableType): ?string
    {
        if (! is_string($auditableType) || trim($auditableType) === '') {
            return null;
        }

        $short = class_basename($auditableType);

        return Str::headline($short);
    }

    /**
     * Strip internal foreign UUID keys and format safe operational key/value pairs.
     *
     * @return array<int, array{label: string, value: string}>
     */
    private function sanitizeDetails(mixed $properties): array
    {
        if (! is_array($properties) || $properties === []) {
            return [];
        }

        $rows = [];
        foreach ($properties as $key => $value) {
            $keyStr = strtolower((string) $key);

            if (
                in_array($keyStr, self::HIDDEN_PROPERTY_KEYS, true)
                || str_ends_with($keyStr, '_id')
                || str_ends_with($keyStr, '_ids')
                || str_ends_with($keyStr, '_uuid')
            ) {
                continue;
            }

            if ($value === null || $value === '') {
                continue;
            }

            if (is_string($value) && Str::isUuid($value)) {
                continue;
            }

            if ($keyStr === 'released_items' && is_array($value)) {
                $totalQty = array_sum(array_map('intval', $value));
                $rows[] = [
                    'label' => 'Items Released',
                    'value' => count($value).' '.Str::plural('item', count($value))." ({$totalQty} total qty)",
                ];

                continue;
            }

            $formatted = $this->formatDetailValue($value);
            if ($formatted === null) {
                continue;
            }

            $rows[] = [
                'label' => Str::headline((string) $key),
                'value' => $formatted,
            ];
        }

        return $rows;
    }

    private function formatDetailValue(mixed $value): ?string
    {
        if (is_bool($value)) {
            return $value ? 'Yes' : 'No';
        }

        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        if (is_string($value)) {
            return $value;
        }

        if (is_array($value)) {
            $cleanParts = [];
            foreach ($value as $k => $v) {
                $kLower = strtolower((string) $k);
                if (
                    in_array($kLower, self::HIDDEN_PROPERTY_KEYS, true)
                    || str_ends_with($kLower, '_id')
                    || (is_string($v) && Str::isUuid($v))
                    || $v === null
                    || $v === ''
                ) {
                    continue;
                }

                if (is_bool($v)) {
                    $cleanParts[] = Str::headline((string) $k).': '.($v ? 'Yes' : 'No');
                } elseif (is_scalar($v)) {
                    $cleanParts[] = is_int($k) ? (string) $v : Str::headline((string) $k).': '.$v;
                }
            }

            return $cleanParts !== [] ? implode(', ', $cleanParts) : null;
        }

        return null;
    }

    private function extractFilters(Request $request): array
    {
        return [
            'search' => trim($request->string('search')->toString()),
            'module' => $request->string('module')->toString(),
            'role' => $request->string('role')->toString(),
            'actor' => $request->string('actor')->toString(),
            'date_from' => $request->string('date_from')->toString(),
            'date_to' => $request->string('date_to')->toString(),
        ];
    }

    private function scopedBaseQuery(): Builder
    {
        return ActivityLog::query()
            ->whereNotIn('module', self::ADMIN_ONLY_MODULES)
            ->where(function ($q) {
                $q->where(function ($portal) {
                    $portal->whereNull('user_id')
                        ->whereIn('module', ['requisitions', 'departments']);
                })->orWhereHas('user', fn ($u) => $u->withTrashed()->whereIn('role', [
                    UserRole::HEAD->value,
                    UserRole::STAFF->value,
                ]));
            });
    }

    private function filteredQuery(array $filters): Builder
    {
        return $this->scopedBaseQuery()
            ->with(['user' => fn ($q) => $q->withTrashed()->select('id', 'name', 'email', 'role')])
            ->when($filters['search'] !== '', function ($q) use ($filters) {
                $like = '%'.addcslashes($filters['search'], '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('description', 'like', $like)
                        ->orWhere('action', 'like', $like)
                        ->orWhere('module', 'like', $like)
                        ->orWhereHas('user', fn ($u) => $u->withTrashed()->where('name', 'like', $like)->orWhere('email', 'like', $like));
                });
            })
            ->when($filters['module'] !== '', fn ($q) => $q->where('module', $filters['module']))
            ->when($filters['role'] !== '', function ($q) use ($filters) {
                if ($filters['role'] === 'portal') {
                    $q->whereNull('user_id')->whereIn('module', ['requisitions', 'departments']);
                } elseif (in_array($filters['role'], [UserRole::HEAD->value, UserRole::STAFF->value], true)) {
                    $q->whereHas('user', fn ($u) => $u->withTrashed()->where('role', $filters['role']));
                } else {
                    // Reject attempts to query disallowed roles (e.g. admin)
                    $q->whereRaw('1 = 0');
                }
            })
            ->when($filters['actor'] !== '', fn ($q) => $q->where('user_id', $filters['actor']))
            ->when(PhDate::dayStart($filters['date_from']), fn ($q, $from) => $q->where('created_at', '>=', $from))
            ->when(PhDate::dayEnd($filters['date_to']), fn ($q, $to) => $q->where('created_at', '<=', $to));
    }
}
