<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\DatabaseBackupService;
use App\Services\AuditLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Throwable;

class BackupController extends Controller
{
    public function index(DatabaseBackupService $service): Response
    {
        return Inertia::render('admin/backups/index', [
            'backups' => $service->listBackups(),
        ]);
    }

    public function store(DatabaseBackupService $service): RedirectResponse
    {
        try {
            $meta = $service->createBackup();
            AuditLogger::log('database_backup', 'created_backup', "Created database backup {$meta['filename']}.", null, $meta);

            return back()->with('success', "Backup created: {$meta['filename']} ({$meta['size_kb']} KB).");
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        } catch (Throwable $e) {
            Log::error('Unexpected error while creating database backup: '.$e->getMessage(), ['exception' => $e]);

            return back()->with('error', 'Unable to create database backup. Please check the system logs.');
        }
    }

    public function upload(Request $request, DatabaseBackupService $service): RedirectResponse
    {
        $request->validate([
            'backup_file' => ['required', 'file', 'extensions:sql', 'max:51200'],
        ], [
            'backup_file.extensions' => 'Only plain .sql backup files are allowed.',
        ]);

        try {
            $meta = $service->storeUploadedBackup($request->file('backup_file'));
            AuditLogger::log('database_backup', 'uploaded_backup', "Uploaded external SQL backup {$meta['filename']}.", null, $meta);

            return back()->with('success', "Backup uploaded and SHA-256 verified: {$meta['filename']} ({$meta['size_kb']} KB).");
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        } catch (Throwable $e) {
            Log::error('Unexpected error while uploading SQL backup: '.$e->getMessage(), ['exception' => $e]);

            return back()->with('error', 'Unable to process the uploaded backup file. Please try again.');
        }
    }

    public function download(string $filename, DatabaseBackupService $service): BinaryFileResponse
    {
        $path = $service->resolveSafePath($filename);
        AuditLogger::log('database_backup', 'downloaded_backup', "Downloaded database backup {$filename}.");

        return response()->download($path);
    }

    public function restore(Request $request, string $filename, DatabaseBackupService $service): RedirectResponse
    {
        $request->validate([
            'confirm_text' => ['required', 'string', 'in:RESTORE'],
            'password' => ['required', 'string', 'current_password'],
        ], [
            'password.current_password' => 'The password you entered does not match your Admin account password.',
        ]);

        try {
            $safetyFile = $service->restoreBackup($filename);
            AuditLogger::log(
                'database_backup',
                'restored_backup',
                "Restored database from backup {$filename} (safety snapshot: {$safetyFile}).",
                null,
                ['restored_from' => $filename, 'safety_snapshot' => $safetyFile]
            );

            return back()->with('warning', "Database restored from {$filename}. Pre-restore safety snapshot saved as {$safetyFile}.");
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        } catch (Throwable $e) {
            Log::error('Unexpected error while restoring database backup: '.$e->getMessage(), ['exception' => $e]);

            return back()->with('error', 'Database restore failed unexpectedly. Please check the system logs.');
        }
    }

    public function destroy(string $filename, DatabaseBackupService $service): RedirectResponse
    {
        try {
            $service->deleteBackup($filename);
            AuditLogger::log('database_backup', 'deleted_backup', "Deleted backup file {$filename}.");

            return back()->with('info', "Backup {$filename} deleted.");
        } catch (HttpExceptionInterface $e) {
            throw $e;
        } catch (RuntimeException $e) {
            return back()->with('error', $e->getMessage());
        } catch (Throwable $e) {
            Log::error('Unexpected error while deleting database backup: '.$e->getMessage(), ['exception' => $e]);

            return back()->with('error', 'Unable to delete the backup file. Please check the system logs.');
        }
    }
}
