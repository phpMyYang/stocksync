<?php

namespace App\Services\FreeSupplies;

use App\Enums\ClaimStatus;
use App\Models\FreeSupplyCampaign;
use App\Models\Student;
use App\Models\StudentClaim;
use Illuminate\Database\Eloquent\Builder;

class FreeSupplyProgressService
{
    public function eligibleStudentsQuery(FreeSupplyCampaign $campaign): Builder
    {
        return Student::query()
            ->where('school_year_id', $campaign->school_year_id)
            ->where('is_active', true)
            ->when(
                $campaign->target_grade_level,
                fn (Builder $q, string $grade) => $q->where('grade_level', $grade)
            )
            ->when(
                $campaign->target_section,
                fn (Builder $q, string $section) => $q->where('section', $section)
            );
    }

    public function isStudentEligible(FreeSupplyCampaign $campaign, Student $student): bool
    {
        if (! $student->is_active || $student->school_year_id !== $campaign->school_year_id) {
            return false;
        }

        if ($campaign->target_grade_level && strcasecmp($campaign->target_grade_level, $student->grade_level) !== 0) {
            return false;
        }

        if ($campaign->target_section && strcasecmp($campaign->target_section, $student->section) !== 0) {
            return false;
        }

        return true;
    }

    public function campaignSummary(FreeSupplyCampaign $campaign): array
    {
        $eligibleIds = $this->eligibleStudentsQuery($campaign)->pluck('id');
        $totalEligible = $eligibleIds->count();

        if ($totalEligible === 0) {
            return [
                'total_eligible' => 0,
                'claimed' => 0,
                'partial' => 0,
                'unclaimed' => 0,
                'completion_rate' => 0,
                'by_grade_section' => [],
            ];
        }

        $claims = StudentClaim::query()
            ->where('campaign_id', $campaign->id)
            ->whereIn('student_id', $eligibleIds)
            ->get(['student_id', 'status'])
            ->keyBy('student_id');

        $students = $this->eligibleStudentsQuery($campaign)
            ->orderBy('grade_level')
            ->orderBy('section')
            ->get(['id', 'grade_level', 'section']);

        $claimedCount = 0;
        $partialCount = 0;
        $breakdown = [];

        foreach ($students as $student) {
            $key = "{$student->grade_level} — {$student->section}";
            if (! isset($breakdown[$key])) {
                $breakdown[$key] = [
                    'grade_level' => $student->grade_level,
                    'section' => $student->section,
                    'eligible' => 0,
                    'claimed' => 0,
                    'partial' => 0,
                    'unclaimed' => 0,
                ];
            }

            $breakdown[$key]['eligible']++;
            $status = $claims->get($student->id)?->status;

            if ($status === ClaimStatus::CLAIMED) {
                $claimedCount++;
                $breakdown[$key]['claimed']++;
            } elseif ($status === ClaimStatus::PARTIAL) {
                $partialCount++;
                $breakdown[$key]['partial']++;
            } else {
                $breakdown[$key]['unclaimed']++;
            }
        }

        $unclaimedCount = max(0, $totalEligible - $claimedCount - $partialCount);

        return [
            'total_eligible' => $totalEligible,
            'claimed' => $claimedCount,
            'partial' => $partialCount,
            'unclaimed' => $unclaimedCount,
            'completion_rate' => round(($claimedCount / $totalEligible) * 100, 1),
            'by_grade_section' => array_values($breakdown),
        ];
    }
}
