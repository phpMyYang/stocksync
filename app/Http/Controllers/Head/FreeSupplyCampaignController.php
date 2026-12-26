<?php

namespace App\Http\Controllers\Head;

use App\Enums\ProductType;
use App\Http\Controllers\Controller;
use App\Http\Requests\FreeSupplies\StoreCampaignRequest;
use App\Models\FreeSupplyCampaign;
use App\Models\FreeSupplyCampaignItem;
use App\Models\Product;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\StudentClaim;
use App\Models\StudentClaimItem;
use App\Services\AuditLogger;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class FreeSupplyCampaignController extends Controller
{
    public function index(Request $request, FreeSupplyProgressService $progress): Response
    {
        $activeSy = SchoolYear::active();

        $campaigns = FreeSupplyCampaign::query()
            ->with(['schoolYear:id,name', 'items.product:id,name,sku,unit_of_measure,stock_quantity'])
            ->latest()
            ->paginate(PerPage::resolve($request, 5, 'per_page', [5, 10, 15, 25]))
            ->withQueryString()
            ->through(function (FreeSupplyCampaign $c) use ($progress) {
                $summary = $progress->campaignSummary($c);

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'description' => $c->description,
                    'school_year' => $c->schoolYear?->name,
                    'target_grade_level' => $c->target_grade_level,
                    'target_section' => $c->target_section,
                    'starts_at' => $c->starts_at?->format('Y-m-d'),
                    'ends_at' => $c->ends_at?->format('Y-m-d'),
                    'is_active' => $c->is_active,
                    'items' => $c->items->map(fn ($i) => [
                        'id' => $i->id,
                        'product_id' => $i->product_id,
                        'name' => $i->product?->name,
                        'sku' => $i->product?->sku,
                        'unit' => $i->product?->unit_of_measure,
                        'stock_quantity' => $i->product?->stock_quantity ?? 0,
                        'quantity_per_student' => $i->quantity_per_student,
                    ]),
                    'progress' => $summary,
                ];
            });

        $kitProducts = Product::query()
            ->where('is_active', true)
            ->where('product_type', ProductType::FREE_STUDENT_KIT)
            ->orderBy('name')
            ->get(['id', 'sku', 'name', 'unit_of_measure', 'stock_quantity']);

        $gradeLevels = Student::query()
            ->when($activeSy, fn ($q) => $q->where('school_year_id', $activeSy->id))
            ->distinct()
            ->orderBy('grade_level')
            ->pluck('grade_level');

        return Inertia::render('head/free-supplies/index', [
            'campaigns' => $campaigns,
            'kitProducts' => $kitProducts,
            'gradeLevels' => $gradeLevels,
            'activeSchoolYear' => $activeSy,
        ]);
    }

    public function store(StoreCampaignRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $activeSy = SchoolYear::active();

        if (! $activeSy) {
            return back()->with('error', 'No active School Year configured.');
        }

        $productIds = collect($data['items'])->pluck('product_id')->unique()->values();
        $validCount = Product::query()
            ->whereIn('id', $productIds)
            ->where('product_type', ProductType::FREE_STUDENT_KIT)
            ->count();

        if ($validCount !== $productIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'Only products classified as Free Student Kit Item can be added to a campaign.',
            ]);
        }

        DB::transaction(function () use ($data, $activeSy, $request) {
            $campaign = FreeSupplyCampaign::create([
                'school_year_id' => $activeSy->id,
                'name' => trim($data['name']),
                'description' => $data['description'] ?? null,
                'target_grade_level' => ! empty($data['target_grade_level']) ? trim($data['target_grade_level']) : null,
                'target_section' => ! empty($data['target_section']) ? trim($data['target_section']) : null,
                'starts_at' => ! empty($data['starts_at']) ? $data['starts_at'] : null,
                'ends_at' => ! empty($data['ends_at']) ? $data['ends_at'] : null,
                'is_active' => (bool) ($data['is_active'] ?? true),
                'created_by' => $request->user()->id,
            ]);

            $deduped = [];
            foreach ($data['items'] as $row) {
                $pid = $row['product_id'];
                $deduped[$pid] = ($deduped[$pid] ?? 0) + (int) $row['quantity_per_student'];
            }

            foreach ($deduped as $pid => $qty) {
                FreeSupplyCampaignItem::create([
                    'campaign_id' => $campaign->id,
                    'product_id' => $pid,
                    'quantity_per_student' => $qty,
                ]);
            }

            AuditLogger::log('free_supplies', 'created_campaign', "Created free supply campaign '{$campaign->name}'.", $campaign);
        });

        return back()->with('success', "Campaign '{$data['name']}' created.");
    }

    public function toggleActive(FreeSupplyCampaign $campaign): RedirectResponse
    {
        $campaign->update(['is_active' => ! $campaign->is_active]);
        AuditLogger::log(
            'free_supplies',
            $campaign->is_active ? 'activated_campaign' : 'paused_campaign',
            ($campaign->is_active ? 'Activated' : 'Paused')." campaign '{$campaign->name}'.",
            $campaign
        );

        return back()->with('info', "Campaign '{$campaign->name}' is now ".($campaign->is_active ? 'active' : 'paused').'.');
    }

    public function destroy(FreeSupplyCampaign $campaign): RedirectResponse
    {
        $campaign->delete();
        AuditLogger::log('free_supplies', 'deleted_campaign', "Moved campaign '{$campaign->name}' to Recycle Bin.", $campaign);

        return back()->with('warning', "Campaign '{$campaign->name}' moved to Recycle Bin.");
    }

    public function update(StoreCampaignRequest $request, FreeSupplyCampaign $campaign): RedirectResponse
    {
        $data = $request->validated();

        $productIds = collect($data['items'])->pluck('product_id')->unique()->values();
        $validCount = Product::query()
            ->whereIn('id', $productIds)
            ->where('product_type', ProductType::FREE_STUDENT_KIT)
            ->count();

        if ($validCount !== $productIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'Only products classified as Free Student Kit Item can be added to a campaign.',
            ]);
        }

        DB::transaction(function () use ($campaign, $data) {
            $campaign->update([
                'name' => trim($data['name']),
                'description' => $data['description'] ?? null,
                'target_grade_level' => ! empty($data['target_grade_level']) ? trim($data['target_grade_level']) : null,
                'target_section' => ! empty($data['target_section']) ? trim($data['target_section']) : null,
                'starts_at' => ! empty($data['starts_at']) ? $data['starts_at'] : null,
                'ends_at' => ! empty($data['ends_at']) ? $data['ends_at'] : null,
            ]);

            $deduped = [];
            foreach ($data['items'] as $row) {
                $pid = $row['product_id'];
                $deduped[$pid] = ($deduped[$pid] ?? 0) + (int) $row['quantity_per_student'];
            }

            $removedProductIds = $campaign->items()
                ->whereNotIn('product_id', array_keys($deduped))
                ->pluck('product_id')
                ->all();

            if ($removedProductIds !== []) {
                $hasClaimedRemoved = StudentClaimItem::query()
                    ->whereIn('product_id', $removedProductIds)
                    ->where('claimed_qty', '>', 0)
                    ->whereHas('claim', fn ($q) => $q->where('campaign_id', $campaign->id))
                    ->exists();

                if ($hasClaimedRemoved) {
                    throw ValidationException::withMessages([
                        'items' => 'Cannot remove a kit item that has already been released to students in this campaign.',
                    ]);
                }
            }

            foreach ($deduped as $pid => $qty) {
                $maxClaimed = (int) StudentClaimItem::query()
                    ->where('product_id', $pid)
                    ->whereHas('claim', fn ($q) => $q->where('campaign_id', $campaign->id))
                    ->max('claimed_qty');

                if ($maxClaimed > $qty) {
                    throw ValidationException::withMessages([
                        'items' => "Cannot lower kit item quantity below {$maxClaimed} because students have already claimed that amount.",
                    ]);
                }
            }

            $campaign->items()
                ->whereNotIn('product_id', array_keys($deduped))
                ->delete();

            foreach ($deduped as $pid => $qty) {
                $existing = FreeSupplyCampaignItem::withTrashed()
                    ->where('campaign_id', $campaign->id)
                    ->where('product_id', $pid)
                    ->first();

                if ($existing) {
                    if ($existing->trashed()) {
                        $existing->restore();
                    }
                    $existing->update(['quantity_per_student' => $qty]);
                } else {
                    FreeSupplyCampaignItem::create([
                        'campaign_id' => $campaign->id,
                        'product_id' => $pid,
                        'quantity_per_student' => $qty,
                    ]);
                }
            }

            AuditLogger::log('free_supplies', 'updated_campaign', "Updated free supply campaign '{$campaign->name}'.", $campaign);
        });

        return back()->with('success', "Campaign '{$data['name']}' updated.");
    }

    public function claims(Request $request, FreeSupplyCampaign $campaign, FreeSupplyProgressService $progress): JsonResponse
    {
        $search = trim($request->string('search')->toString());
        $status = trim($request->string('status', 'all')->toString());
        $perPage = min(200, max(10, (int) $request->integer('per_page', 100)));

        $query = $progress->eligibleStudentsQuery($campaign);

        if ($search !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $query->where(function ($sub) use ($like) {
                $sub->where('student_number', 'like', $like)
                    ->orWhere('lrn', 'like', $like)
                    ->orWhere('first_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('grade_level', 'like', $like)
                    ->orWhere('strand', 'like', $like)
                    ->orWhere('section', 'like', $like);
            });
        }

        if (in_array($status, ['claimed', 'partial'], true)) {
            $query->whereExists(function ($sub) use ($campaign, $status) {
                $sub->selectRaw('1')
                    ->from('student_claims')
                    ->whereColumn('student_claims.student_id', 'students.id')
                    ->where('student_claims.campaign_id', $campaign->id)
                    ->where('student_claims.status', $status)
                    ->whereNull('student_claims.deleted_at');
            });
        } elseif ($status === 'unclaimed') {
            $query->whereNotExists(function ($sub) use ($campaign) {
                $sub->selectRaw('1')
                    ->from('student_claims')
                    ->whereColumn('student_claims.student_id', 'students.id')
                    ->where('student_claims.campaign_id', $campaign->id)
                    ->whereNull('student_claims.deleted_at');
            });
        }

        $paginator = $query
            ->orderBy('grade_level')
            ->orderBy('section')
            ->orderBy('last_name')
            ->paginate($perPage, ['id', 'student_number', 'lrn', 'first_name', 'middle_name', 'last_name', 'suffix', 'grade_level', 'strand', 'section']);

        $studentIds = $paginator->getCollection()->pluck('id')->all();

        $claims = $studentIds === []
            ? collect()
            : StudentClaim::query()
                ->with('releaser:id,name')
                ->where('campaign_id', $campaign->id)
                ->whereIn('student_id', $studentIds)
                ->get(['id', 'student_id', 'reference_number', 'status', 'claimed_at', 'released_by'])
                ->keyBy('student_id');

        $rows = $paginator->getCollection()->map(function (Student $s) use ($claims) {
            $claim = $claims->get($s->id);

            return [
                'student_id' => $s->id,
                'student_number' => $s->student_number,
                'lrn' => $s->lrn,
                'full_name' => $s->full_name,
                'grade_level' => $s->grade_level,
                'strand' => $s->strand,
                'section' => $s->section,
                'status' => $claim?->status?->value ?? 'unclaimed',
                'claim_number' => $claim?->reference_number,
                'claimed_at' => PhDate::dateTime($claim?->claimed_at),
                'released_by' => $claim?->releaser?->name,
            ];
        })->values()->all();

        return response()->json([
            'campaign' => [
                'id' => $campaign->id,
                'name' => $campaign->name,
            ],
            'rows' => $rows,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }
}
