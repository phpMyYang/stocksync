<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\RecycleBinService;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RecycleBinController extends Controller
{
    public function index(Request $request, RecycleBinService $service): Response
    {
        $type = $request->string('type', 'all')->toString();

        return Inertia::render('admin/recycle-bin/index', [
            'items' => $service->listTrashed($type),
            'retentionDays' => $service->retentionDays(),
            'selectedType' => $type,
            'types' => collect(RecycleBinService::MODELS)
                ->map(fn ($meta, $key) => ['value' => $key, 'label' => $meta['label']])
                ->values(),
        ]);
    }

    public function restore(string $type, string $id, RecycleBinService $service): RedirectResponse
    {
        $record = $service->findTrashed($type, $id);
        $record->restore();

        AuditLogger::log('recycle_bin', 'restored_record', "Restored {$type} record ({$id}) from Recycle Bin.", $record);

        return back()->with('success', 'Record restored successfully.');
    }

    public function forceDelete(string $type, string $id, RecycleBinService $service): RedirectResponse
    {
        $record = $service->findTrashed($type, $id);
        $record->forceDelete();

        AuditLogger::log('recycle_bin', 'purged_record', "Permanently purged {$type} record ({$id}) from Recycle Bin.");

        return back()->with('warning', 'Record permanently deleted.');
    }

    public function purgeExpired(RecycleBinService $service): RedirectResponse
    {
        $count = $service->purgeExpired();
        AuditLogger::log('recycle_bin', 'purged_expired', "Ran retention purge ({$count} record(s) permanently removed).");

        return back()->with('info', "Purged {$count} expired record(s).");
    }
}
