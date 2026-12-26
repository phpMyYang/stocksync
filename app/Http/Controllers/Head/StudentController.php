<?php

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Http\Requests\FreeSupplies\StoreStudentRequest;
use App\Jobs\ImportStudentsJob;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Services\AuditLogger;
use App\Support\CsvSanitizer;
use App\Support\PerPage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StudentController extends Controller
{
    public function index(Request $request): Response
    {
        $activeSy = SchoolYear::active();
        $schoolYearId = $request->string('school_year_id')->toString() ?: $activeSy?->id;
        $filters = [
            'school_year_id' => $schoolYearId,
            'search' => trim($request->string('search')->toString()),
            'grade_level' => $request->string('grade_level')->toString(),
            'strand' => $request->string('strand')->toString(),
            'section' => $request->string('section')->toString(),
        ];

        $students = $this->filteredQuery($filters)
            ->with('schoolYear:id,name')
            ->orderBy('grade_level')
            ->orderBy('strand')
            ->orderBy('section')
            ->orderBy('last_name')
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        $gradeLevels = Student::query()
            ->when($schoolYearId, fn ($q) => $q->where('school_year_id', $schoolYearId))
            ->distinct()
            ->orderBy('grade_level')
            ->pluck('grade_level');

        $strands = Student::query()
            ->when($schoolYearId, fn ($q) => $q->where('school_year_id', $schoolYearId))
            ->when($filters['grade_level'] !== '', fn ($q) => $q->where('grade_level', $filters['grade_level']))
            ->whereNotNull('strand')
            ->where('strand', '!=', '')
            ->distinct()
            ->orderBy('strand')
            ->pluck('strand');

        $sections = Student::query()
            ->when($schoolYearId, fn ($q) => $q->where('school_year_id', $schoolYearId))
            ->when($filters['grade_level'] !== '', fn ($q) => $q->where('grade_level', $filters['grade_level']))
            ->when($filters['strand'] !== '', fn ($q) => $q->where('strand', $filters['strand']))
            ->distinct()
            ->orderBy('section')
            ->pluck('section');

        return Inertia::render('head/students/index', [
            'students' => $students,
            'schoolYears' => SchoolYear::query()->latest('starts_at')->get(['id', 'name', 'is_active']),
            'activeSchoolYear' => $activeSy,
            'gradeLevels' => $gradeLevels,
            'strands' => $strands,
            'sections' => $sections,
            'filters' => $filters,
            'recentImports' => $this->recentImportStatuses(),
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $activeSy = SchoolYear::active();
        $schoolYearId = $request->string('school_year_id')->toString() ?: $activeSy?->id;
        $filters = [
            'school_year_id' => $schoolYearId,
            'search' => trim($request->string('search')->toString()),
            'grade_level' => $request->string('grade_level')->toString(),
            'strand' => $request->string('strand')->toString(),
            'section' => $request->string('section')->toString(),
        ];

        $query = $this->filteredQuery($filters)
            ->with('schoolYear:id,name')
            ->orderBy('grade_level')
            ->orderBy('strand')
            ->orderBy('section')
            ->orderBy('last_name');

        $count = (clone $query)->count();
        $filename = 'stocksync_students_roster_'.now()->format('Ymd_His').'.csv';

        AuditLogger::log(
            'students',
            'exported_students_csv',
            "Exported {$count} student roster record(s) to CSV.",
            null,
            ['count' => $count, 'filters' => $filters]
        );

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            CsvSanitizer::writeBom($out);
            CsvSanitizer::putRow($out, [
                'School Year',
                'Student Number',
                'LRN',
                'Last Name',
                'First Name',
                'Middle Name',
                'Suffix',
                'Grade Level',
                'Strand',
                'Section',
                'Status',
            ]);
            $query->limit(25000)->chunk(500, function ($chunk) use ($out) {
                foreach ($chunk as $s) {
                    CsvSanitizer::putRow($out, [
                        $s->schoolYear?->name ?? '',
                        $s->student_number,
                        $s->lrn ?? '',
                        $s->last_name,
                        $s->first_name,
                        $s->middle_name ?? '',
                        $s->suffix ?? '',
                        $s->grade_level,
                        $s->strand ?? '',
                        $s->section,
                        $s->is_active ? 'Active' : 'Inactive',
                    ]);
                }
            });
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function store(StoreStudentRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $syId = $data['school_year_id'] ?: SchoolYear::activeId();

        if (! $syId) {
            return back()->with('error', 'No active School Year found.');
        }

        $student = Student::create([
            'school_year_id' => $syId,
            'student_number' => strtoupper(trim($data['student_number'])),
            'lrn' => ! empty($data['lrn']) ? trim($data['lrn']) : null,
            'first_name' => trim($data['first_name']),
            'last_name' => trim($data['last_name']),
            'middle_name' => ! empty($data['middle_name']) ? trim($data['middle_name']) : null,
            'suffix' => ! empty($data['suffix']) ? trim($data['suffix']) : null,
            'grade_level' => trim($data['grade_level']),
            'strand' => ! empty($data['strand']) ? trim($data['strand']) : null,
            'section' => trim($data['section']),
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);

        AuditLogger::log('students', 'created_student', "Added student {$student->student_number} ({$student->full_name}).", $student);

        return back()->with('success', "Student {$student->student_number} added.");
    }

    public function update(StoreStudentRequest $request, Student $student): RedirectResponse
    {
        $data = $request->validated();

        $student->update([
            'student_number' => strtoupper(trim($data['student_number'])),
            'lrn' => ! empty($data['lrn']) ? trim($data['lrn']) : null,
            'first_name' => trim($data['first_name']),
            'last_name' => trim($data['last_name']),
            'middle_name' => ! empty($data['middle_name']) ? trim($data['middle_name']) : null,
            'suffix' => ! empty($data['suffix']) ? trim($data['suffix']) : null,
            'grade_level' => trim($data['grade_level']),
            'strand' => ! empty($data['strand']) ? trim($data['strand']) : null,
            'section' => trim($data['section']),
            'is_active' => (bool) ($data['is_active'] ?? $student->is_active),
        ]);

        AuditLogger::log('students', 'updated_student', "Updated student {$student->student_number} ({$student->full_name}).", $student);

        return back()->with('success', "Student {$student->student_number} updated.");
    }

    public function destroy(Student $student): RedirectResponse
    {
        $student->delete();
        AuditLogger::log('students', 'deleted_student', "Moved student {$student->student_number} to Recycle Bin.", $student);

        return back()->with('warning', "Student {$student->student_number} moved to Recycle Bin.");
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['uuid', 'exists:students,id'],
        ]);

        $count = DB::transaction(function () use ($validated) {
            $items = Student::query()->whereIn('id', $validated['ids'])->get();
            foreach ($items as $item) {
                $item->delete();
            }

            return $items->count();
        });

        AuditLogger::log('students', 'bulk_deleted_students', "Moved {$count} student ".Str::plural('record', $count).' to Recycle Bin.', null, ['count' => $count]);

        return back()->with('warning', "{$count} ".Str::plural('student', $count).' moved to Recycle Bin.');
    }

    public function importCsv(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'csv_file' => ['required', 'file', 'mimes:csv,txt', 'max:10240'],
            'school_year_id' => ['nullable', 'uuid', 'exists:school_years,id'],
        ]);

        $syId = $validated['school_year_id'] ?? SchoolYear::activeId();
        if (! $syId) {
            return back()->with('error', 'No active School Year configured.');
        }

        $batchId = now()->format('Ymd_His').'_'.Str::lower(Str::random(6));
        $storedPath = $request->file('csv_file')->storeAs('imports', "students_{$batchId}.csv");

        $reportDir = storage_path('app/imports/reports');
        if (! File::isDirectory($reportDir)) {
            File::makeDirectory($reportDir, 0775, true);
        }

        File::put(
            $reportDir.DIRECTORY_SEPARATOR."status_{$batchId}.json",
            json_encode([
                'batch_id' => $batchId,
                'status' => 'queued',
                'updated_at' => now()->toDateTimeString(),
            ], JSON_PRETTY_PRINT)
        );

        $this->pruneOldImportReports($reportDir);
        ImportStudentsJob::dispatch($batchId, $storedPath, $syId, $request->user()->id);

        AuditLogger::log(
            'students',
            'csv_import_queued',
            "Queued student CSV import (Batch {$batchId}).",
            null,
            ['batch_id' => $batchId, 'school_year_id' => $syId]
        );

        return back()->with('info', "CSV import queued (Batch {$batchId}). Refresh in a few seconds to view results.");
    }

    public function downloadTemplate(): StreamedResponse
    {
        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            CsvSanitizer::writeBom($out);
            CsvSanitizer::putRow($out, ['student_number', 'lrn', 'first_name', 'middle_name', 'last_name', 'suffix', 'grade_level', 'strand', 'section']);
            CsvSanitizer::putRow($out, ['2026-0001', '136472180001', 'Juan', 'Santos', 'Dela Cruz', 'Jr.', 'Grade 11', 'STEM', 'St. Matthew']);
            CsvSanitizer::putRow($out, ['2026-0002', '136472180002', 'Maria', '', 'Reyes', '', 'Grade 11', 'ABM', 'St. Luke']);
            fclose($out);
        }, 'stocksync_students_template.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    public function downloadErrorReport(string $filename): BinaryFileResponse
    {
        $clean = basename($filename);
        abort_unless($clean === $filename && str_starts_with($clean, 'errors_') && str_ends_with($clean, '.csv'), 404);

        $path = storage_path('app/imports/reports/'.$clean);
        abort_unless(File::exists($path), 404);

        return response()->download($path, $clean, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function filteredQuery(array $filters): Builder
    {
        return Student::query()
            ->when($filters['school_year_id'] ?? null, fn ($q, $syId) => $q->where('school_year_id', $syId))
            ->when(($filters['search'] ?? '') !== '', function ($q) use ($filters) {
                $like = '%'.addcslashes($filters['search'], '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('student_number', 'like', $like)
                        ->orWhere('lrn', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('middle_name', 'like', $like)
                        ->orWhere('last_name', 'like', $like)
                        ->orWhere('suffix', 'like', $like)
                        ->orWhere('strand', 'like', $like);
                });
            })
            ->when(($filters['grade_level'] ?? '') !== '', fn ($q) => $q->where('grade_level', $filters['grade_level']))
            ->when(($filters['strand'] ?? '') !== '', fn ($q) => $q->where('strand', $filters['strand']))
            ->when(($filters['section'] ?? '') !== '', fn ($q) => $q->where('section', $filters['section']));
    }

    private function recentImportStatuses(): array
    {
        $dir = storage_path('app/imports/reports');
        if (! File::isDirectory($dir)) {
            return [];
        }

        $statuses = [];
        foreach (File::files($dir) as $file) {
            if (! str_starts_with($file->getFilename(), 'status_') || $file->getExtension() !== 'json') {
                continue;
            }
            $decoded = json_decode(File::get($file->getPathname()), true);
            if (is_array($decoded)) {
                $statuses[] = $decoded;
            }
        }

        usort($statuses, fn ($a, $b) => strcmp((string) ($b['updated_at'] ?? ''), (string) ($a['updated_at'] ?? '')));

        return array_slice($statuses, 0, 5);
    }

    private function pruneOldImportReports(string $reportDir): void
    {
        if (! File::isDirectory($reportDir)) {
            return;
        }

        $cutoff = now()->subDays(30)->getTimestamp();
        $files = collect(File::files($reportDir))
            ->sortByDesc(fn ($f) => $f->getMTime())
            ->values();

        foreach ($files->slice(30) as $old) {
            if ($old->getMTime() < $cutoff) {
                File::delete($old->getPathname());
            }
        }
    }
}
