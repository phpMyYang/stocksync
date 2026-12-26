<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\RecycleBinService;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class RecycleBinController extends Controller
{
    public function index(Request $request, RecycleBinService $service): Response
    {
        $type = $request->string('type', 'all')->toString();
        $search = trim($request->string('search')->toString());
        $result = $service->listTrashedWithMeta($type, $search);

        return Inertia::render('admin/recycle-bin/index', [
            'items' => $result['items'],
            'totalCount' => $result['total_count'],
            'isCapped' => $result['is_capped'],
            'retentionDays' => $service->retentionDays(),
            'selectedType' => $type,
            'search' => $search,
            'types' => collect(RecycleBinService::MODELS)
                ->map(fn ($meta, $key) => ['value' => $key, 'label' => $meta['label']])
                ->values(),
        ]);
    }

    public function restore(string $type, string $id, RecycleBinService $service): RedirectResponse
    {
        $record = $service->findTrashed($type, $id);
        $record->restore();

        $label = $service->describeRecord($type, $record);
        AuditLogger::log('recycle_bin', 'restored_record', "Restored {$type} record '{$label}' from Recycle Bin.", $record);

        return back()->with('success', 'Record restored successfully.');
    }

    public function forceDelete(string $type, string $id, RecycleBinService $service): RedirectResponse
    {
        $record = $service->findTrashed($type, $id);

        if (! $service->safeForceDelete($record)) {
            return back()->with(
                'error',
                'Cannot permanently purge this record because it is linked to historical transactions (sales, stock ledger, requisitions, or claims). Keep it archived to preserve audit integrity.'
            );
        }

        $label = $service->describeRecord($type, $record);
        AuditLogger::log('recycle_bin', 'purged_record', "Permanently purged {$type} record '{$label}' from Recycle Bin.");

        return back()->with('warning', 'Record permanently deleted.');
    }

    public function bulkRestore(Request $request, RecycleBinService $service): RedirectResponse
    {
        $allowedTypes = array_keys(RecycleBinService::MODELS);
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.type' => ['required', 'string', 'in:'.implode(',', $allowedTypes)],
            'items.*.id' => ['required', 'uuid'],
        ]);

        $count = 0;
        foreach ($validated['items'] as $entry) {
            $record = $service->findTrashed($entry['type'], $entry['id']);
            $record->restore();
            $count++;
        }

        AuditLogger::log('recycle_bin', 'bulk_restored_records', "Bulk restored {$count} ".Str::plural('record', $count).' from Recycle Bin.', null, ['count' => $count]);

        return back()->with('success', "Restored {$count} ".Str::plural('record', $count).' successfully.');
    }

    public function bulkForceDelete(Request $request, RecycleBinService $service): RedirectResponse
    {
        $allowedTypes = array_keys(RecycleBinService::MODELS);
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:100'],
            'items.*.type' => ['required', 'string', 'in:'.implode(',', $allowedTypes)],
            'items.*.id' => ['required', 'uuid'],
        ]);

        $purged = 0;
        $skipped = 0;

        foreach ($validated['items'] as $entry) {
            $record = $service->findTrashed($entry['type'], $entry['id']);
            if ($service->safeForceDelete($record)) {
                $purged++;
            } else {
                $skipped++;
            }
        }

        if ($purged === 0 && $skipped > 0) {
            return back()->with(
                'error',
                "Could not purge {$skipped} ".Str::plural('record', $skipped).' because they are referenced by historical transactions.'
            );
        }

        AuditLogger::log(
            'recycle_bin',
            'bulk_purged_records',
            "Bulk permanently purged {$purged} ".Str::plural('record', $purged).' from Recycle Bin'
                .($skipped > 0 ? " ({$skipped} locked ".Str::plural('record', $skipped).' skipped).' : '.'),
            null,
            ['purged' => $purged, 'skipped' => $skipped]
        );

        $msg = "Permanently purged {$purged} ".Str::plural('record', $purged).'.';
        if ($skipped > 0) {
            $msg .= " Skipped {$skipped} ".Str::plural('record', $skipped).' linked to historical transactions.';
        }

        return back()->with('warning', $msg);
    }

    public function purgeExpired(RecycleBinService $service): RedirectResponse
    {
        $result = $service->purgeExpiredDetailed();
        $purged = $result['purged'];
        $skipped = $result['skipped'];

        AuditLogger::log(
            'recycle_bin',
            'purged_expired',
            "Ran retention purge ({$purged} ".Str::plural('record', $purged).' permanently removed'
                .($skipped > 0 ? ", {$skipped} locked ".Str::plural('record', $skipped).' skipped' : '').').',
            null,
            $result
        );

        $msg = "Purged {$purged} expired ".Str::plural('record', $purged).'.';
        if ($skipped > 0) {
            $msg .= " Skipped {$skipped} ".Str::plural('record', $skipped).' locked by historical transactions.';
        }

        return back()->with($skipped > 0 ? 'warning' : 'info', $msg);
    }
}
