<?php

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Http\Requests\FreeSupplies\StoreStudentRequest;
use App\Jobs\ImportStudentsJob;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Services\AuditLogger;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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
        $activeSy = SchoolYear::query()->where('is_active', true)->first();
        $schoolYearId = $request->string('school_year_id')->toString() ?: $activeSy?->id;
        $filters = $request->only(['search', 'grade_level', 'section']);
        $filters['school_year_id'] = $schoolYearId;

        $students = Student::query()
            ->with('schoolYear:id,name')
            ->when($schoolYearId, fn ($q) => $q->where('school_year_id', $schoolYearId))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('student_number', 'like', "%{$search}%")
                        ->orWhere('first_name', 'like', "%{$search}%")
                        ->orWhere('last_name', 'like', "%{$search}%");
                });
            })
            ->when($filters['grade_level'] ?? null, fn ($q, $g) => $q->where('grade_level', $g))
            ->when($filters['section'] ?? null, fn ($q, $s) => $q->where('section', $s))
            ->orderBy('grade_level')
            ->orderBy('section')
            ->orderBy('last_name')
            ->paginate(PerPage::resolve($request, 15))
            ->withQueryString();

        $gradeLevels = Student::query()
            ->when($schoolYearId, fn ($q) => $q->where('school_year_id', $schoolYearId))
            ->distinct()
            ->orderBy('grade_level')
            ->pluck('grade_level');

        return Inertia::render('head/students/index', [
            'students' => $students,
            'schoolYears' => SchoolYear::query()->latest('starts_at')->get(['id', 'name', 'is_active']),
            'activeSchoolYear' => $activeSy,
            'gradeLevels' => $gradeLevels,
            'filters' => $filters,
            'recentImports' => $this->recentImportStatuses(),
        ]);
    }

    public function store(StoreStudentRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $syId = $data['school_year_id'] ?: SchoolYear::where('is_active', true)->value('id');

        if (! $syId) {
            return back()->with('error', 'No active School Year found.');
        }

        $student = Student::create([
            'school_year_id' => $syId,
            'student_number' => strtoupper(trim($data['student_number'])),
            'first_name' => trim($data['first_name']),
            'last_name' => trim($data['last_name']),
            'middle_name' => ! empty($data['middle_name']) ? trim($data['middle_name']) : null,
            'grade_level' => trim($data['grade_level']),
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
            'first_name' => trim($data['first_name']),
            'last_name' => trim($data['last_name']),
            'middle_name' => ! empty($data['middle_name']) ? trim($data['middle_name']) : null,
            'grade_level' => trim($data['grade_level']),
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
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['uuid', 'exists:students,id'],
        ]);

        $items = Student::query()->whereIn('id', $validated['ids'])->get();
        foreach ($items as $item) {
            $item->delete();
        }
        $count = $items->count();

        AuditLogger::log('students', 'bulk_deleted_students', "Moved {$count} student ".Str::plural('record', $count).' to Recycle Bin.', null, ['count' => $count]);

        return back()->with('warning', "{$count} ".Str::plural('student', $count).' moved to Recycle Bin.');
    }

    public function importCsv(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'csv_file' => ['required', 'file', 'mimes:csv,txt', 'max:10240'],
            'school_year_id' => ['nullable', 'uuid', 'exists:school_years,id'],
        ]);

        $syId = $validated['school_year_id'] ?? SchoolYear::where('is_active', true)->value('id');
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

        ImportStudentsJob::dispatch($batchId, $storedPath, $syId, $request->user()->id);

        return back()->with('info', "CSV import queued (Batch {$batchId}). Refresh in a few seconds to view results.");
    }

    public function downloadTemplate(): StreamedResponse
    {
        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['student_number', 'first_name', 'last_name', 'middle_name', 'grade_level', 'section']);
            fputcsv($out, ['2026-0001', 'Juan', 'Dela Cruz', 'Santos', 'Grade 11', 'STEM-A']);
            fputcsv($out, ['2026-0002', 'Maria', 'Reyes', '', 'Grade 11', 'STEM-A']);
            fclose($out);
        }, 'stocksync_students_template.csv', ['Content-Type' => 'text/csv']);
    }

    public function downloadErrorReport(string $filename): BinaryFileResponse
    {
        $clean = basename($filename);
        abort_unless($clean === $filename && str_starts_with($clean, 'errors_') && str_ends_with($clean, '.csv'), 404);

        $path = storage_path('app/imports/reports/'.$clean);
        abort_unless(File::exists($path), 404);

        return response()->download($path);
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
}
