<?php

namespace App\Http\Controllers\Head;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\AuditLogger;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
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

    public function index(Request $request): Response
    {
        $filters = $this->extractFilters($request);

        $logs = $this->filteredQuery($filters)
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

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
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [
                'Timestamp',
                'Actor Name',
                'Actor Email',
                'Role',
                'Module',
                'Action',
                'Description',
                'IP Address',
                'Properties JSON',
            ]);

            $query->limit(10000)->chunk(500, function ($chunk) use ($out) {
                foreach ($chunk as $log) {
                    fputcsv($out, [
                        PhDate::dateTime($log->created_at, withSeconds: true),
                        $this->csvSafe($log->user?->name ?? 'Public Portal'),
                        $this->csvSafe($log->user?->email ?? '-'),
                        $this->csvSafe($log->user?->role?->value ?? 'portal'),
                        $this->csvSafe((string) $log->module),
                        $this->csvSafe((string) $log->action),
                        $this->csvSafe((string) $log->description),
                        $this->csvSafe((string) ($log->ip_address ?? '-')),
                        $this->csvSafe($log->properties ? json_encode($log->properties) : ''),
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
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
            ->when($filters['date_from'] !== '', fn ($q) => $q->whereDate('created_at', '>=', $filters['date_from']))
            ->when($filters['date_to'] !== '', fn ($q) => $q->whereDate('created_at', '<=', $filters['date_to']));
    }

    private function csvSafe(string $value): string
    {
        return preg_match('/^[=+\-@]/', $value) === 1 ? "'".$value : $value;
    }
}
