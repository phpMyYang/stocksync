<?php

namespace App\Http\Controllers\Admin;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use App\Services\AuditArchiveService;
use App\Services\AuditLogger;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $this->extractFilters($request);

        $logs = $this->filteredQuery($filters)
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        $modules = ActivityLog::query()->distinct()->orderBy('module')->pluck('module');
        $actors = User::withTrashed()
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role'])
            ->map(fn (User $u) => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'role' => $u->role?->value ?? (string) $u->role,
            ]);

        return Inertia::render('admin/audit-logs/index', [
            'archiveSummary' => app(AuditArchiveService::class)->summary(),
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
            'audit_logs',
            'exported_csv',
            'Exported filtered system audit trail to CSV.',
            null,
            array_filter($filters, fn ($v) => $v !== '')
        );

        $filename = 'stocksync_audit_logs_'.now()->format('Ymd_His').'.csv';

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
                'Target Type',
                'Target ID',
                'Properties JSON',
            ]);

            $query->limit(10000)->chunk(500, function ($chunk) use ($out) {
                foreach ($chunk as $log) {
                    fputcsv($out, [
                        PhDate::dateTime($log->created_at, withSeconds: true),
                        $this->csvSafe($log->user?->name ?? 'System'),
                        $this->csvSafe($log->user?->email ?? '-'),
                        $this->csvSafe($log->user?->role?->value ?? 'system'),
                        $this->csvSafe((string) $log->module),
                        $this->csvSafe((string) $log->action),
                        $this->csvSafe((string) $log->description),
                        $this->csvSafe((string) ($log->ip_address ?? '-')),
                        $this->csvSafe((string) ($log->auditable_type ?? '-')),
                        $this->csvSafe((string) ($log->auditable_id ?? '-')),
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

    private function filteredQuery(array $filters): Builder
    {
        return ActivityLog::query()
            ->with(['user' => fn ($q) => $q->withTrashed()->select('id', 'name', 'email', 'role')])
            ->when($filters['search'] !== '', function ($q) use ($filters) {
                $like = '%'.addcslashes($filters['search'], '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('description', 'like', $like)
                        ->orWhere('action', 'like', $like)
                        ->orWhere('ip_address', 'like', $like)
                        ->orWhereHas('user', fn ($u) => $u->withTrashed()->where('name', 'like', $like)->orWhere('email', 'like', $like));
                });
            })
            ->when($filters['module'] !== '', fn ($q) => $q->where('module', $filters['module']))
            ->when($filters['role'] !== '', function ($q) use ($filters) {
                if ($filters['role'] === 'system') {
                    $q->whereNull('user_id');
                } elseif (in_array($filters['role'], [UserRole::ADMIN->value, UserRole::HEAD->value, UserRole::STAFF->value], true)) {
                    $q->whereHas('user', fn ($u) => $u->withTrashed()->where('role', $filters['role']));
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

    public function archiveAndPrune(Request $request, AuditArchiveService $archiveService): RedirectResponse
    {
        $request->validate([
            'confirmation' => ['required', 'string', 'in:ARCHIVE'],
            'password' => ['required', 'string', 'current_password'],
        ], [
            'confirmation.in' => 'Please type ARCHIVE in uppercase to confirm.',
            'password.current_password' => 'The password you entered does not match your Admin account password.',
        ]);

        try {
            try {
                $result = $archiveService->archiveAndPrune($request->user());
            } catch (RuntimeException $e) {
                Log::error('Audit archive & prune failed: '.$e->getMessage(), ['exception' => $e]);

                return back()->with('error', $e->getMessage());
            } catch (Throwable $e) {
                Log::error('Unexpected audit archive & prune failure: '.$e->getMessage(), ['exception' => $e]);

                return back()->with('error', 'Unable to archive audit logs right now. Please check the system logs.');
            }
        } catch (RuntimeException $e) {
            Log::error('Audit archive & prune failed: '.$e->getMessage(), ['exception' => $e]);

            return back()->with('error', $e->getMessage());
        } catch (Throwable $e) {
            Log::error('Unexpected audit archive & prune failure: '.$e->getMessage(), ['exception' => $e]);

            return back()->with('error', 'Unable to archive audit logs right now. Please check the system logs.');
        }

        if ($result['archived_count'] === 0) {
            return back()->with(
                'info',
                "No audit log records older than {$result['retention_days']} days were found to archive."
            );
        }

        return back()->with(
            'success',
            "Archived and pruned {$result['archived_count']} expired audit log record(s) into {$result['filename']} (SHA-256 verified)."
        );
    }

    public function downloadArchive(
        Request $request,
        string $filename,
        AuditArchiveService $archiveService
    ): BinaryFileResponse|RedirectResponse {
        $path = $archiveService->resolveArchivePath($filename);

        if (! $archiveService->verifyArchiveIntegrity($path)) {
            return back()->with(
                'error',
                "Archive integrity check failed for {$filename}. File checksum does not match its SHA-256 record."
            );
        }

        AuditLogger::log(
            'audit_logs',
            'downloaded_audit_archive',
            "Downloaded verified audit trail archive {$filename}.",
            $request->user(),
            ['archive_filename' => $filename]
        );

        return response()->download($path, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
