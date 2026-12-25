<?php

namespace App\Jobs;

use App\Enums\UserRole;
use App\Models\Student;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\NotificationCenterService;
use App\Services\Realtime\RealtimeBroadcaster;
use App\Support\CsvSanitizer;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ImportStudentsJob implements ShouldQueue
{
    use Queueable;

    public int $timeout = 300;

    public function __construct(
        public readonly string $batchId,
        public readonly string $csvRelativePath,
        public readonly string $schoolYearId,
        public readonly string $uploadedById
    ) {}

    public function handle(): void
    {
        $fullPath = Storage::disk('local')->path($this->csvRelativePath);
        $reportDir = storage_path('app/imports/reports');
        if (! File::isDirectory($reportDir)) {
            File::makeDirectory($reportDir, 0775, true);
        }

        $this->writeStatus('processing', [
            'started_at' => now()->toDateTimeString(),
        ]);

        if (! File::exists($fullPath)) {
            $this->writeStatus('failed', ['error' => 'Uploaded CSV file not found.']);

            return;
        }

        $handle = fopen($fullPath, 'r');
        if ($handle === false) {
            $this->writeStatus('failed', ['error' => 'Unable to open uploaded CSV file.']);

            return;
        }

        $existingNumbers = Student::query()
            ->withTrashed()
            ->where('school_year_id', $this->schoolYearId)
            ->pluck('student_number')
            ->map(fn ($n) => strtoupper(trim((string) $n)))
            ->flip()
            ->all();

        $existingLrns = Student::query()
            ->withTrashed()
            ->where('school_year_id', $this->schoolYearId)
            ->whereNotNull('lrn')
            ->where('lrn', '!=', '')
            ->pluck('lrn')
            ->map(fn ($n) => strtoupper(trim((string) $n)))
            ->flip()
            ->all();

        $seenInFile = [];
        $seenLrnsInFile = [];
        $inserted = 0;
        $failedRows = [];
        $rowNum = 0;
        $headerMap = null;
        $batchBuffer = [];

        try {
            while (($row = fgetcsv($handle)) !== false) {
                $rowNum++;

                if (count(array_filter($row, fn ($v) => trim((string) $v) !== '')) === 0) {
                    continue;
                }

                if ($headerMap === null) {
                    $normalized = array_map(
                        fn ($h) => strtolower(trim(preg_replace('/^\xEF\xBB\xBF/', '', (string) $h))),
                        $row
                    );
                    $headerMap = array_flip($normalized);

                    foreach (['student_number', 'lrn', 'first_name', 'last_name', 'grade_level', 'strand', 'section'] as $requiredCol) {
                        if (! array_key_exists($requiredCol, $headerMap)) {
                            fclose($handle);
                            $this->writeStatus('failed', [
                                'error' => "Missing required CSV header column: {$requiredCol}",
                            ]);

                            return;
                        }
                    }

                    continue;
                }

                $get = fn (string $col): string => isset($headerMap[$col]) ? trim((string) ($row[$headerMap[$col]] ?? '')) : '';

                $studentNumber = strtoupper($get('student_number'));
                $lrn = $get('lrn');
                $lrnKey = strtoupper($lrn);
                $firstName = $get('first_name');
                $lastName = $get('last_name');
                $middleName = $get('middle_name');
                $suffix = $get('suffix');
                $gradeLevel = $get('grade_level');
                $strand = $get('strand');
                $section = $get('section');

                $errors = [];
                if ($studentNumber === '') {
                    $errors[] = 'Missing student_number';
                } elseif (mb_strlen($studentNumber) > 50) {
                    $errors[] = 'student_number exceeds 50 chars';
                }
                if ($lrn === '') {
                    $errors[] = 'Missing lrn';
                } elseif (! preg_match('/^[0-9]{1,20}$/', $lrn)) {
                    $errors[] = 'lrn must be digits only (max 20 digits)';
                }
                if ($firstName === '') {
                    $errors[] = 'Missing first_name';
                } elseif (mb_strlen($firstName) > 100) {
                    $errors[] = 'first_name exceeds 100 chars';
                }
                if ($middleName !== '' && mb_strlen($middleName) > 100) {
                    $errors[] = 'middle_name exceeds 100 chars';
                }
                if ($lastName === '') {
                    $errors[] = 'Missing last_name';
                } elseif (mb_strlen($lastName) > 100) {
                    $errors[] = 'last_name exceeds 100 chars';
                }
                if ($suffix !== '' && mb_strlen($suffix) > 20) {
                    $errors[] = 'suffix exceeds 20 chars';
                }
                if ($gradeLevel === '') {
                    $errors[] = 'Missing grade_level';
                } elseif (mb_strlen($gradeLevel) > 50) {
                    $errors[] = 'grade_level exceeds 50 chars';
                }
                if ($strand === '') {
                    $errors[] = 'Missing strand';
                } elseif (mb_strlen($strand) > 60) {
                    $errors[] = 'strand exceeds 60 chars';
                }
                if ($section === '') {
                    $errors[] = 'Missing section';
                } elseif (mb_strlen($section) > 80) {
                    $errors[] = 'section exceeds 80 chars';
                }

                if ($studentNumber !== '') {
                    if (isset($seenInFile[$studentNumber])) {
                        $errors[] = 'Duplicate student_number inside CSV file';
                    } elseif (isset($existingNumbers[$studentNumber])) {
                        $errors[] = 'Student Number already exists in this School Year';
                    }
                }

                if ($lrn !== '') {
                    if (isset($seenLrnsInFile[$lrnKey])) {
                        $errors[] = 'Duplicate LRN inside CSV file';
                    } elseif (isset($existingLrns[$lrnKey])) {
                        $errors[] = 'LRN already exists in this School Year';
                    }
                }

                if (! empty($errors)) {
                    $failedRows[] = [
                        $rowNum,
                        $studentNumber,
                        $lrn,
                        $firstName,
                        $middleName,
                        $lastName,
                        $suffix,
                        $gradeLevel,
                        $strand,
                        $section,
                        implode('; ', $errors),
                    ];

                    continue;
                }

                $seenInFile[$studentNumber] = true;
                if ($lrn !== '') {
                    $seenLrnsInFile[$lrnKey] = true;
                }
                $now = now();

                $batchBuffer[] = [
                    'id' => (string) Str::uuid7(),
                    'school_year_id' => $this->schoolYearId,
                    'student_number' => $studentNumber,
                    'lrn' => $lrn !== '' ? $lrn : null,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'middle_name' => $middleName !== '' ? $middleName : null,
                    'suffix' => $suffix !== '' ? $suffix : null,
                    'grade_level' => $gradeLevel,
                    'strand' => $strand !== '' ? $strand : null,
                    'section' => $section,
                    'is_active' => true,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                if (count($batchBuffer) >= 200) {
                    Student::insert($batchBuffer);
                    $inserted += count($batchBuffer);
                    $batchBuffer = [];
                }
            }

            if (! empty($batchBuffer)) {
                Student::insert($batchBuffer);
                $inserted += count($batchBuffer);
            }

            fclose($handle);

            $errorReportFile = null;
            if (! empty($failedRows)) {
                $errorReportFile = "errors_{$this->batchId}.csv";
                $errHandle = fopen($reportDir.DIRECTORY_SEPARATOR.$errorReportFile, 'w');
                CsvSanitizer::writeBom($errHandle);
                CsvSanitizer::putRow($errHandle, ['row_number', 'student_number', 'lrn', 'first_name', 'middle_name', 'last_name', 'suffix', 'grade_level', 'strand', 'section', 'errors']);
                foreach ($failedRows as $failedRow) {
                    CsvSanitizer::putRow($errHandle, $failedRow);
                }
                fclose($errHandle);
            }

            $this->writeStatus('completed', [
                'inserted' => $inserted,
                'failed' => count($failedRows),
                'error_report' => $errorReportFile,
                'finished_at' => now()->toDateTimeString(),
            ]);

            $actor = User::find($this->uploadedById);
            AuditLogger::log(
                'students',
                'csv_imported',
                "Queued student CSV import finished: {$inserted} added, ".count($failedRows).' skipped/failed.',
                null,
                ['batch_id' => $this->batchId, 'inserted' => $inserted, 'failed' => count($failedRows)],
                $actor
            );
        } catch (Throwable $e) {
            if (is_resource($handle)) {
                fclose($handle);
            }
            Log::error("Student CSV import failed (Batch {$this->batchId}): ".$e->getMessage(), ['exception' => $e]);
            $this->writeStatus('failed', ['error' => 'An unexpected error occurred while processing the CSV file. Please verify the file format or contact the system administrator.']);
            throw $e;
        } finally {
            Storage::disk('local')->delete($this->csvRelativePath);
        }
    }

    private function writeStatus(string $status, array $extra = []): void
    {
        $statusFile = storage_path("app/imports/reports/status_{$this->batchId}.json");
        $payload = [
            'batch_id' => $this->batchId,
            'status' => $status,
            'updated_at' => now()->toDateTimeString(),
            ...$extra,
        ];

        File::put($statusFile, json_encode($payload, JSON_PRETTY_PRINT));

        if ($status === 'completed') {
            $inserted = (int) ($extra['inserted'] ?? 0);
            $failed = (int) ($extra['failed'] ?? 0);

            NotificationCenterService::notifyRole(UserRole::HEAD, [
                'category' => 'free_supplies',
                'tone' => $failed > 0 ? 'amber' : 'emerald',
                'icon' => 'audit',
                'title_key' => 'notif.head.csv_done_title',
                'title_params' => ['batch' => $this->batchId],
                'body_key' => 'notif.head.csv_done_body',
                'body_params' => ['inserted' => $inserted, 'failed' => $failed],
                'href' => '/head/students',
            ]);

            RealtimeBroadcaster::notifyHead(
                type: 'students.import_completed',
                title: 'Student CSV Import Finished',
                message: "Batch {$this->batchId} finished: {$inserted} added, {$failed} skipped.",
                severity: $failed > 0 ? 'warning' : 'success',
                meta: ['batch_id' => $this->batchId]
            );
        } elseif ($status === 'failed') {
            $errorText = Str::limit((string) ($extra['error'] ?? 'Unknown error'), 140);

            try {
                $actor = User::find($this->uploadedById);
                AuditLogger::log(
                    'students',
                    'csv_import_failed',
                    "Queued student CSV import failed (Batch {$this->batchId}): {$errorText}",
                    null,
                    ['batch_id' => $this->batchId, 'error' => $errorText],
                    $actor
                );
            } catch (Throwable) {
                // Avoid masking the original import failure if audit logging cannot write
            }

            NotificationCenterService::notifyRole(UserRole::HEAD, [
                'category' => 'free_supplies',
                'tone' => 'rose',
                'icon' => 'alert',
                'title_key' => 'notif.head.csv_failed_title',
                'title_params' => ['batch' => $this->batchId],
                'body_key' => 'notif.head.csv_failed_body',
                'body_params' => ['error' => $errorText],
                'href' => '/head/students',
            ]);

            RealtimeBroadcaster::notifyHead(
                type: 'students.import_failed',
                title: 'Student CSV Import Failed',
                message: "Batch {$this->batchId} failed: {$errorText}",
                severity: 'error',
                meta: ['batch_id' => $this->batchId]
            );
        }
    }
}
