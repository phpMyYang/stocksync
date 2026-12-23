<?php

namespace App\Http\Controllers\Head;

use App\Actions\Requisition\ReviewRequisitionAction;
use App\Enums\RequisitionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requisition\ReviewRequisitionRequest;
use App\Models\Department;
use App\Models\Requisition;
use App\Models\SystemSetting;
use App\Services\Requisition\DepartmentQuotaService;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class RequisitionController extends Controller
{
    public function index(Request $request, DepartmentQuotaService $quotaService): Response
    {
        $filters = $request->only(['status', 'department_id', 'search']);

        $paginator = Requisition::query()
            ->with([
                'department:id,name,code,monthly_quota',
                'encoder:id,name',
                'reviewer:id,name',
                'releaser:id,name',
                'items.product:id,name,sku,unit_of_measure,stock_quantity,cost_price',
            ])
            ->when(($filters['status'] ?? null) && $filters['status'] !== 'all', fn ($q) => $q->where('status', $filters['status']))
            ->when($filters['department_id'] ?? null, fn ($q, $deptId) => $q->where('department_id', $deptId))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $like = '%'.addcslashes(trim((string) $search), '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('reference_number', 'like', $like)
                        ->orWhere('requester_name', 'like', $like)
                        ->orWhere('purpose', 'like', $like);
                });
            })
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        $deptIds = $paginator->getCollection()->pluck('department_id')->filter()->unique()->values()->all();
        $spendMap = $quotaService->monthlySpendMap($deptIds);

        $requisitions = $paginator->through(function (Requisition $req) use ($spendMap, $quotaService) {
            $quota = $req->department?->monthly_quota !== null
                ? (float) $req->department->monthly_quota
                : null;
            $used = $spendMap[$req->department_id] ?? 0.0;

            $req->setAttribute('quota_summary', $quotaService->formatSummary($quota, $used));

            return $req;
        });

        $settings = Schema::hasTable('system_settings')
            ? SystemSetting::query()
                ->whereIn('key', ['school_name', 'school_logo', 'receipt_header'])
                ->pluck('value', 'key')
            : collect();

        return Inertia::render('head/requisitions/index', [
            'requisitions' => $requisitions,
            'departments' => Department::query()->orderBy('name')->get(['id', 'name', 'code']),
            'filters' => $filters,
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? '',
            ],
            'stats' => [
                'pending' => Requisition::where('status', RequisitionStatus::PENDING)->count(),
                'ready' => Requisition::whereIn('status', [
                    RequisitionStatus::APPROVED,
                    RequisitionStatus::PARTIALLY_APPROVED,
                    RequisitionStatus::READY_FOR_PICKUP,
                ])->count(),
                'released_today' => Requisition::where('status', RequisitionStatus::RELEASED)
                    ->whereDate('released_at', today())
                    ->count(),
            ],
        ]);
    }

    public function review(
        ReviewRequisitionRequest $request,
        Requisition $requisition,
        ReviewRequisitionAction $action
    ): RedirectResponse {
        $updated = $action->execute($requisition->id, $request->validated(), $request->user());

        return back()->with('success', "Requisition {$updated->reference_number} updated to ".str_replace('_', ' ', $updated->status->value).'.');
    }
}
