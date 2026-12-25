<?php

namespace App\Services\FreeSupplies;

use App\Enums\ClaimStatus;
use App\Models\FreeSupplyCampaign;
use App\Models\Student;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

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
        $rows = DB::table('students')
            ->leftJoin('student_claims', function ($join) use ($campaign) {
                $join->on('student_claims.student_id', '=', 'students.id')
                    ->where('student_claims.campaign_id', '=', $campaign->id)
                    ->whereNull('student_claims.deleted_at');
            })
            ->where('students.school_year_id', $campaign->school_year_id)
            ->where('students.is_active', true)
            ->whereNull('students.deleted_at')
            ->when(
                $campaign->target_grade_level,
                fn ($q, string $grade) => $q->where('students.grade_level', $grade)
            )
            ->when(
                $campaign->target_section,
                fn ($q, string $section) => $q->where('students.section', $section)
            )
            ->groupBy('students.grade_level', 'students.section')
            ->orderBy('students.grade_level')
            ->orderBy('students.section')
            ->selectRaw(
                'students.grade_level, students.section, '.
                'COUNT(*) as eligible, '.
                'SUM(CASE WHEN student_claims.status = ? THEN 1 ELSE 0 END) as claimed, '.
                'SUM(CASE WHEN student_claims.status = ? THEN 1 ELSE 0 END) as partial',
                [ClaimStatus::CLAIMED->value, ClaimStatus::PARTIAL->value]
            )
            ->get();

        if ($rows->isEmpty()) {
            return [
                'total_eligible' => 0,
                'claimed' => 0,
                'partial' => 0,
                'unclaimed' => 0,
                'completion_rate' => 0,
                'by_grade_section' => [],
            ];
        }

        $totalEligible = 0;
        $claimedCount = 0;
        $partialCount = 0;
        $breakdown = [];

        foreach ($rows as $row) {
            $eligible = (int) $row->eligible;
            $claimed = (int) $row->claimed;
            $partial = (int) $row->partial;
            $unclaimed = max(0, $eligible - $claimed - $partial);

            $totalEligible += $eligible;
            $claimedCount += $claimed;
            $partialCount += $partial;

            $breakdown[] = [
                'grade_level' => (string) $row->grade_level,
                'section' => (string) $row->section,
                'eligible' => $eligible,
                'claimed' => $claimed,
                'partial' => $partial,
                'unclaimed' => $unclaimed,
            ];
        }

        $unclaimedCount = max(0, $totalEligible - $claimedCount - $partialCount);

        return [
            'total_eligible' => $totalEligible,
            'claimed' => $claimedCount,
            'partial' => $partialCount,
            'unclaimed' => $unclaimedCount,
            'completion_rate' => round(($claimedCount / $totalEligible) * 100, 1),
            'by_grade_section' => $breakdown,
        ];
    }
}
