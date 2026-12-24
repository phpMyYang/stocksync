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
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FreeSupplyController extends Controller
{
    public function index(Request $request, FreeSupplyProgressService $progress): Response
    {
        $activeSy = SchoolYear::query()->where('is_active', true)->first();
        $search = trim($request->string('search')->toString());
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

        $matchedStudents = collect();
        if ($like !== null && $activeSy) {
            $matchedStudents = Student::query()
                ->where('school_year_id', $activeSy->id)
                ->where('is_active', true)
                ->where(function ($q) use ($like) {
                    $q->where('student_number', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('last_name', 'like', $like);
                })
                ->orderBy('last_name')
                ->limit(15)
                ->get(['id', 'school_year_id', 'student_number', 'first_name', 'middle_name', 'last_name', 'grade_level', 'section', 'is_active']);
        }

        // Auto-select exact barcode/ID match if student_id isn't explicitly chosen
        $student = null;
        if ($selectedStudentId !== '') {
            $student = Student::query()->find($selectedStudentId);
        } elseif ($search !== '' && $matchedStudents->count() === 1) {
            $student = $matchedStudents->first();
        } elseif ($search !== '') {
            $student = $matchedStudents->first(fn ($s) => strcasecmp($s->student_number, $search) === 0);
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
                    'claimed_at' => $claim?->claimed_at?->format('Y-m-d H:i'),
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
                    'starts_at' => $campaign->starts_at?->format('Y-m-d'),
                    'ends_at' => $campaign->ends_at?->format('Y-m-d'),
                ];
            }
        }

        $myClaims = StudentClaim::query()
            ->with([
                'campaign:id,name',
                'student:id,student_number,first_name,middle_name,last_name,grade_level,section',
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
                                ->orWhere('first_name', 'like', $claimLike)
                                ->orWhere('last_name', 'like', $claimLike);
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
                    'student:id,student_number,first_name,middle_name,last_name,grade_level,section',
                    'releaser:id,name',
                    'items.product:id,name,sku,unit_of_measure',
                ])
                ->find($lastClaimId)
            : null;

        $settings = SystemSetting::query()
            ->whereIn('key', ['school_name', 'school_logo', 'receipt_header'])
            ->pluck('value', 'key');

        return Inertia::render('staff/free-supplies/index', [
            'search' => $search,
            'matchedStudents' => $matchedStudents->map(fn ($s) => [
                'id' => $s->id,
                'student_number' => $s->student_number,
                'full_name' => $s->full_name,
                'grade_level' => $s->grade_level,
                'section' => $s->section,
            ]),
            'selectedStudent' => $student ? [
                'id' => $student->id,
                'student_number' => $student->student_number,
                'full_name' => $student->full_name,
                'grade_level' => $student->grade_level,
                'section' => $student->section,
            ] : null,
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
            staff: $request->user()
        );

        return back()
            ->with('last_claim_slip_id', $claim->id)
            ->with('success', "Kit release recorded ({$claim->status->value}). Claim Slip: {$claim->reference_number}");
    }
}
