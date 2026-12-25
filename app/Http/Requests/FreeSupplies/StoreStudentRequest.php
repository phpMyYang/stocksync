<?php

namespace App\Http\Requests\FreeSupplies;

use App\Models\SchoolYear;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isHead() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $lrn = trim((string) $this->input('lrn', ''));
        $middle = trim((string) $this->input('middle_name', ''));
        $suffix = trim((string) $this->input('suffix', ''));
        $strand = trim((string) $this->input('strand', ''));

        $this->merge([
            'student_number' => strtoupper(trim((string) $this->input('student_number', ''))),
            'lrn' => $lrn !== '' ? $lrn : null,
            'first_name' => trim((string) $this->input('first_name', '')),
            'last_name' => trim((string) $this->input('last_name', '')),
            'middle_name' => $middle !== '' ? $middle : null,
            'suffix' => $suffix !== '' ? $suffix : null,
            'grade_level' => trim((string) $this->input('grade_level', '')),
            'strand' => $strand !== '' ? $strand : null,
            'section' => trim((string) $this->input('section', '')),
        ]);
    }

    public function rules(): array
    {
        $studentId = $this->route('student')?->id;
        $schoolYearId = $this->input('school_year_id') ?: SchoolYear::where('is_active', true)->value('id');

        return [
            'school_year_id' => ['nullable', 'uuid', 'exists:school_years,id'],
            'student_number' => [
                'required',
                'string',
                'max:50',
                Rule::unique('students', 'student_number')
                    ->where(fn ($q) => $q->where('school_year_id', $schoolYearId))
                    ->ignore($studentId),
            ],
            'lrn' => [
                'required',
                'string',
                'max:20',
                'regex:/^[0-9]{1,20}$/',
                Rule::unique('students', 'lrn')
                    ->where(fn ($q) => $q->where('school_year_id', $schoolYearId))
                    ->ignore($studentId),
            ],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'suffix' => ['nullable', 'string', 'max:20'],
            'grade_level' => ['required', 'string', 'max:50'],
            'strand' => ['required', 'string', 'max:60'],
            'section' => ['required', 'string', 'max:80'],
            'is_active' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'lrn.regex' => 'LRN must contain digits only (up to 20 digits).',
        ];
    }
}
