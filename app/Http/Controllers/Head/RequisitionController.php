<?php

namespace App\Http\Controllers\Head;

use App\Actions\Requisition\ReviewRequisitionAction;
use App\Enums\RequisitionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requisition\ReviewRequisitionRequest;
use App\Models\Department;
use App\Models\Requisition;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RequisitionController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['status', 'department_id', 'search']);

        $requisitions = Requisition::query()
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
                $q->where(function ($sub) use ($search) {
                    $sub->where('reference_number', 'like', "%{$search}%")
                        ->orWhere('requester_name', 'like', "%{$search}%")
                        ->orWhere('purpose', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        return Inertia::render('head/requisitions/index', [
            'requisitions' => $requisitions,
            'departments' => Department::query()->orderBy('name')->get(['id', 'name', 'code']),
            'filters' => $filters,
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
