<?php

namespace App\Http\Controllers\Staff;

use App\Actions\FreeSupplies\ReleaseStudentKitAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\FreeSupplies\ReleaseStudentKitRequest;
use App\Models\FreeSupplyCampaign;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\StudentClaim;
use App\Models\SystemSetting;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FreeSupplyController extends Controller
{
    public function index(Request $request, FreeSupplyProgressService $progress): Response
    {
        $activeSy = SchoolYear::query()->where('is_active', true)->first();
        $rawSearch = preg_replace('/[\x00-\x1F\x7F]+/', '', $request->string('search')->toString()) ?? '';
        $search = trim(preg_replace('/^(?:lrn|student\s*(?:id|no\.?|number)?|id)\s*[:#\-]\s*/i', '', $rawSearch) ?? $rawSearch);
        $selectedStudentId = $request->string('student_id')->toString();
        $claimSearch = trim($request->string('claim_search')->toString());
        $claimStatus = trim($request->string('claim_status')->toString());

        $like = $search !== '' ? '%'.addcslashes($search, '%_\\').'%' : null;
        $claimLike = $claimSearch !== '' ? '%'.addcslashes($claimSearch, '%_\\').'%' : null;

        $allActiveCampaigns = FreeSupplyCampaign::query()
            ->with(['items.product:id,name,sku,unit_of_measure,stock_quantity'])
            ->when($activeSy, fn ($q) => $q->where('school_year_id', $activeSy->id))
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        $activeCampaigns = $allActiveCampaigns
            ->filter(fn (FreeSupplyCampaign $c) => $c->isWithinScheduleWindow())
            ->values();

        $studentColumns = [
            'id',
            'school_year_id',
            'student_number',
            'lrn',
            'first_name',
            'middle_name',
            'last_name',
            'suffix',
            'grade_level',
            'strand',
            'section',
            'is_active',
        ];

        $normalized = preg_replace('/[\s-]+/', '', $search) ?? '';
        $normalizedLike = $normalized !== '' ? '%'.addcslashes($normalized, '%_\\').'%' : null;

        $matchedStudents = collect();
        if ($like !== null && $activeSy) {
            $tokens = preg_split('/\s+/', $search) ?: [];

            $matchedStudents = Student::query()
                ->where('school_year_id', $activeSy->id)
                ->where('is_active', true)
                ->where(function ($q) use ($like, $tokens, $normalized, $normalizedLike) {
                    $q->where('student_number', 'like', $like)
                        ->orWhere('lrn', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('middle_name', 'like', $like)
                        ->orWhere('last_name', 'like', $like)
                        ->orWhere('strand', 'like', $like)
                        ->orWhere('section', 'like', $like);

                    if ($normalizedLike !== null && $normalized !== '') {
                        $q->orWhereRaw("REPLACE(REPLACE(student_number, '-', ''), ' ', '') LIKE ?", [$normalizedLike])
                            ->orWhereRaw("REPLACE(REPLACE(COALESCE(lrn, ''), '-', ''), ' ', '') LIKE ?", [$normalizedLike]);
                    }

                    if (count($tokens) > 1) {
                        $q->orWhere(function ($nameQuery) use ($tokens) {
                            foreach ($tokens as $token) {
                                $tokenLike = '%'.addcslashes($token, '%_\\').'%';
                                $nameQuery->where(function ($sub) use ($tokenLike) {
                                    $sub->where('first_name', 'like', $tokenLike)
                                        ->orWhere('middle_name', 'like', $tokenLike)
                                        ->orWhere('last_name', 'like', $tokenLike)
                                        ->orWhere('suffix', 'like', $tokenLike);
                                });
                            }
                        });
                    }
                })
                ->orderBy('last_name')
                ->limit(15)
                ->get($studentColumns);
        }

        // Auto-select exact Student Number or LRN barcode scan match
        $student = null;
        if ($selectedStudentId !== '' && $activeSy) {
            $student = Student::query()
                ->where('school_year_id', $activeSy->id)
                ->where('is_active', true)
                ->find($selectedStudentId);
        } elseif ($search !== '' && $matchedStudents->count() === 1) {
            $student = $matchedStudents->first();
        } elseif ($search !== '') {
            $student = $matchedStudents->first(function ($s) use ($search, $normalized) {
                $sn = (string) $s->student_number;
                $lrn = (string) ($s->lrn ?? '');
                $snNorm = preg_replace('/[\s-]+/', '', $sn) ?? '';
                $lrnNorm = preg_replace('/[\s-]+/', '', $lrn) ?? '';

                return strcasecmp($sn, $search) === 0
                    || ($lrn !== '' && strcasecmp($lrn, $search) === 0)
                    || ($normalized !== '' && strcasecmp($snNorm, $normalized) === 0)
                    || ($normalized !== '' && $lrnNorm !== '' && strcasecmp($lrnNorm, $normalized) === 0);
            });
        }

        $eligibleCampaigns = [];
        $scheduledCampaignNotices = [];
        if ($student) {
            $existingClaims = StudentClaim::query()
                ->with('items')
                ->where('student_id', $student->id)
                ->get()
                ->keyBy('campaign_id');

            foreach ($activeCampaigns as $campaign) {
                if (! $progress->isStudentEligible($campaign, $student)) {
                    continue;
                }

                $claim = $existingClaims->get($campaign->id);
                $claimItemsByProduct = $claim ? $claim->items->keyBy('product_id') : collect();

                $eligibleCampaigns[] = [
                    'id' => $campaign->id,
                    'name' => $campaign->name,
                    'description' => $campaign->description,
                    'claim_status' => $claim?->status?->value ?? 'unclaimed',
                    'claim_reference' => $claim?->reference_number,
                    'claimed_at' => PhDate::dateTime($claim?->claimed_at),
                    'items' => $campaign->items->map(function ($ci) use ($claimItemsByProduct) {
                        $claimedQty = (int) ($claimItemsByProduct->get($ci->product_id)?->claimed_qty ?? 0);
                        $requiredQty = (int) $ci->quantity_per_student;

                        return [
                            'product_id' => $ci->product_id,
                            'name' => $ci->product?->name,
                            'sku' => $ci->product?->sku,
                            'unit' => $ci->product?->unit_of_measure,
                            'stock_quantity' => (int) ($ci->product?->stock_quantity ?? 0),
                            'required_qty' => $requiredQty,
                            'claimed_qty' => $claimedQty,
                            'remaining_qty' => max(0, $requiredQty - $claimedQty),
                        ];
                    })->values(),
                ];
            }

            foreach ($allActiveCampaigns as $campaign) {
                $window = $campaign->scheduleStatus();
                if ($window === 'open' || ! $progress->isStudentEligible($campaign, $student)) {
                    continue;
                }
                $scheduledCampaignNotices[] = [
                    'id' => $campaign->id,
                    'name' => $campaign->name,
                    'schedule_status' => $window,
                    'starts_at' => PhDate::date($campaign->starts_at),
                    'ends_at' => PhDate::date($campaign->ends_at),
                ];
            }
        }

        $studentRelation = 'student:id,student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section';

        $myClaims = StudentClaim::query()
            ->with([
                'campaign:id,name',
                $studentRelation,
                'releaser:id,name',
                'items.product:id,name,sku,unit_of_measure',
            ])
            ->where('released_by', $request->user()->id)
            ->when($claimLike !== null, function ($q) use ($claimLike) {
                $q->where(function ($sub) use ($claimLike) {
                    $sub->where('reference_number', 'like', $claimLike)
                        ->orWhereHas('campaign', fn ($cq) => $cq->where('name', 'like', $claimLike))
                        ->orWhereHas('student', function ($sq) use ($claimLike) {
                            $sq->where('student_number', 'like', $claimLike)
                                ->orWhere('lrn', 'like', $claimLike)
                                ->orWhere('first_name', 'like', $claimLike)
                                ->orWhere('last_name', 'like', $claimLike)
                                ->orWhere('strand', 'like', $claimLike);
                        });
                });
            })
            ->when(
                in_array($claimStatus, ['claimed', 'partial'], true),
                fn ($q) => $q->where('status', $claimStatus)
            )
            ->latest('claimed_at')
            ->paginate(PerPage::resolve($request, 10, 'claims_per_page'), ['*'], 'claims_page')
            ->withQueryString();

        $lastClaimId = $request->session()->pull('last_claim_slip_id');
        $lastSlip = $lastClaimId
            ? StudentClaim::query()
                ->with([
                    'campaign:id,name',
                    $studentRelation,
                    'releaser:id,name',
                    'items.product:id,name,sku,unit_of_measure',
                ])
                ->find($lastClaimId)
            : null;

        $settings = SystemSetting::query()
            ->whereIn('key', ['school_name', 'school_logo', 'receipt_header'])
            ->pluck('value', 'key');

        $formatStudent = fn (Student $s) => [
            'id' => $s->id,
            'student_number' => $s->student_number,
            'lrn' => $s->lrn,
            'full_name' => $s->full_name,
            'suffix' => $s->suffix,
            'grade_level' => $s->grade_level,
            'strand' => $s->strand,
            'section' => $s->section,
        ];

        return Inertia::render('staff/free-supplies/index', [
            'search' => $search,
            'matchedStudents' => $matchedStudents->map($formatStudent),
            'selectedStudent' => $student ? $formatStudent($student) : null,
            'eligibleCampaigns' => $eligibleCampaigns,
            'scheduledCampaignNotices' => $scheduledCampaignNotices,
            'myClaims' => $myClaims,
            'claimFilters' => [
                'claim_search' => $claimSearch,
                'claim_status' => $claimStatus,
            ],
            'lastSlip' => $lastSlip,
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? '',
            ],
        ]);
    }

    public function release(ReleaseStudentKitRequest $request, ReleaseStudentKitAction $action): RedirectResponse
    {
        $data = $request->validated();

        $claim = $action->execute(
            campaignId: $data['campaign_id'],
            studentId: $data['student_id'],
            releaseItems: $data['items'],
            remarks: $data['remarks'] ?? null,
            staff: $request->user(),
            receivedByName: $data['received_by_name'] ?? null,
            signatureData: $data['signature_data'] ?? null
        );

        return back()
            ->with('last_claim_slip_id', $claim->id)
            ->with('success', "Kit release recorded ({$claim->status->value}). Claim Slip: {$claim->reference_number}");
    }
}
