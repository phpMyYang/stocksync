<?php

namespace App\Http\Controllers\Head;

use App\Actions\Requisition\ReviewRequisitionAction;
use App\Enums\RequisitionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requisition\ReviewRequisitionRequest;
use App\Models\Department;
use App\Models\Requisition;
use App\Models\SystemSetting;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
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

        $departmentMonthlyUsed = DB::table('requisitions')
            ->join('requisition_items', 'requisitions.id', '=', 'requisition_items.requisition_id')
            ->join('products', 'requisition_items.product_id', '=', 'products.id')
            ->where('requisitions.status', RequisitionStatus::RELEASED->value)
            ->whereNull('requisitions.deleted_at')
            ->whereNull('requisition_items.deleted_at')
            ->whereBetween('requisitions.released_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->groupBy('requisitions.department_id')
            ->selectRaw('requisitions.department_id, COALESCE(SUM(requisition_items.released_qty * products.cost_price), 0) as used_amount')
            ->pluck('used_amount', 'department_id')
            ->map(fn ($v) => round((float) $v, 2))
            ->all();

        $brandingSettings = Schema::hasTable('system_settings')
            ? SystemSetting::query()
                ->whereIn('key', [
                    'school_name',
                    'school_logo',
                    'receipt_header',
                    'receipt_footer',
                    'school_address',
                    'school_mobile',
                    'school_telephone',
                    'school_email',
                ])
                ->pluck('value', 'key')
            : collect();

        return Inertia::render('head/requisitions/index', [
            'requisitions' => $requisitions,
            'departments' => Department::query()->orderBy('name')->get(['id', 'name', 'code']),
            'departmentMonthlyUsed' => $departmentMonthlyUsed,
            'branding' => [
                'school_name' => $brandingSettings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $brandingSettings['school_logo'] ?? null,
                'receipt_header' => $brandingSettings['receipt_header'] ?? '',
                'receipt_footer' => $brandingSettings['receipt_footer'] ?? '',
                'school_address' => $brandingSettings['school_address'] ?? '',
                'school_mobile' => $brandingSettings['school_mobile'] ?? '',
                'school_telephone' => $brandingSettings['school_telephone'] ?? '',
                'school_email' => $brandingSettings['school_email'] ?? '',
            ],
            'filters' => $filters,
            'stats' => [
                'pending' => Requisition::where('status', RequisitionStatus::PENDING)->count(),
                'ready' => Requisition::whereIn('status', [
                    RequisitionStatus::APPROVED,
                    RequisitionStatus::PARTIALLY_APPROVED,
                    RequisitionStatus::READY_FOR_PICKUP,
                ])->count(),
                'released_today' => Requisition::where('status', RequisitionStatus::RELEASED)
                    ->whereBetween('released_at', PhDate::todayRange())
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
