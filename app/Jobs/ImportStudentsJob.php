<?php

namespace App\Jobs;

use App\Models\Student;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\File;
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

        $seenInFile = [];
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

                    foreach (['student_number', 'first_name', 'last_name', 'grade_level', 'section'] as $requiredCol) {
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
                $firstName = $get('first_name');
                $lastName = $get('last_name');
                $middleName = $get('middle_name');
                $gradeLevel = $get('grade_level');
                $section = $get('section');

                $errors = [];
                if ($studentNumber === '') {
                    $errors[] = 'Missing student_number/LRN';
                } elseif (strlen($studentNumber) > 50) {
                    $errors[] = 'student_number exceeds 50 chars';
                }
                if ($firstName === '') {
                    $errors[] = 'Missing first_name';
                }
                if ($lastName === '') {
                    $errors[] = 'Missing last_name';
                }
                if ($gradeLevel === '') {
                    $errors[] = 'Missing grade_level';
                }
                if ($section === '') {
                    $errors[] = 'Missing section';
                }

                if ($studentNumber !== '') {
                    if (isset($seenInFile[$studentNumber])) {
                        $errors[] = 'Duplicate student_number inside CSV file';
                    } elseif (isset($existingNumbers[$studentNumber])) {
                        $errors[] = 'Student ID/LRN already exists in this School Year';
                    }
                }

                if (! empty($errors)) {
                    $failedRows[] = [
                        $rowNum,
                        $studentNumber,
                        $firstName,
                        $lastName,
                        $middleName,
                        $gradeLevel,
                        $section,
                        implode('; ', $errors),
                    ];

                    continue;
                }

                $seenInFile[$studentNumber] = true;
                $now = now();

                $batchBuffer[] = [
                    'id' => (string) Str::uuid7(),
                    'school_year_id' => $this->schoolYearId,
                    'student_number' => $studentNumber,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'middle_name' => $middleName !== '' ? $middleName : null,
                    'grade_level' => $gradeLevel,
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
                fputcsv($errHandle, ['row_number', 'student_number', 'first_name', 'last_name', 'middle_name', 'grade_level', 'section', 'errors']);
                foreach ($failedRows as $failedRow) {
                    fputcsv($errHandle, $failedRow);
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
            $this->writeStatus('failed', ['error' => $e->getMessage()]);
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
    }
}
