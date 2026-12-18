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
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'grade_level' => ['required', 'string', 'max:50'],
            'section' => ['required', 'string', 'max:80'],
            'is_active' => ['boolean'],
        ];
    }
}
