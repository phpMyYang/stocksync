<?php

namespace App\Http\Controllers\Staff;

use App\Actions\Requisition\CreateRequisitionAction;
use App\Actions\Requisition\ReleaseRequisitionAction;
use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requisition\ReleaseRequisitionRequest;
use App\Http\Requests\Requisition\StoreWalkInRequisitionRequest;
use App\Models\Department;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\SystemSetting;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RequisitionController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $user->loadMissing('staffPermissions');
        $canRelease = (bool) ($user->staffPermissions?->can_release_dept_requisitions ?? false);
        $canEncode = (bool) ($user->staffPermissions?->can_encode_dept_requisitions ?? false);

        $search = trim($request->string('search')->toString());
        $departmentId = trim($request->string('department_id')->toString());
        $like = $search !== '' ? '%'.addcslashes($search, '%_\\').'%' : null;

        $applyFilters = function ($query) use ($departmentId, $like) {
            $query
                ->when($departmentId !== '', fn ($q) => $q->where('department_id', $departmentId))
                ->when($like !== null, function ($q) use ($like) {
                    $q->where(function ($sub) use ($like) {
                        $sub->where('reference_number', 'like', $like)
                            ->orWhere('requester_name', 'like', $like)
                            ->orWhere('purpose', 'like', $like)
                            ->orWhereHas('department', fn ($dq) => $dq->where('name', 'like', $like)->orWhere('code', 'like', $like));
                    });
                });
        };

        $releasable = $canRelease
            ? Requisition::query()
                ->with([
                    'department:id,name,code',
                    'reviewer:id,name',
                    'items.product:id,name,sku,unit_of_measure,stock_quantity',
                ])
                ->whereIn('status', [
                    RequisitionStatus::APPROVED,
                    RequisitionStatus::PARTIALLY_APPROVED,
                    RequisitionStatus::READY_FOR_PICKUP,
                ])
                ->tap($applyFilters)
                ->latest('reviewed_at')
                ->paginate(PerPage::resolve($request, 10, 'releasable_per_page'), ['*'], 'releasable_page')
                ->withQueryString()
            : null;

        $myEncoded = $canEncode
            ? Requisition::query()
                ->with([
                    'department:id,name,code',
                    'reviewer:id,name',
                    'items.product:id,name,sku,unit_of_measure',
                ])
                ->where('encoded_by', $user->id)
                ->tap($applyFilters)
                ->latest()
                ->paginate(PerPage::resolve($request, 10, 'encoded_per_page'), ['*'], 'encoded_page')
                ->withQueryString()
            : null;

        $myReleased = Requisition::query()
            ->with([
                'department:id,name,code',
                'releaser:id,name',
                'reviewer:id,name',
                'items.product:id,name,sku,unit_of_measure',
            ])
            ->where('released_by', $user->id)
            ->latest('released_at')
            ->paginate(PerPage::resolve($request, 10, 'released_per_page'), ['*'], 'released_page')
            ->withQueryString();

        $lastSlipId = $request->session()->pull('last_issuance_slip_id');
        $lastSlip = $lastSlipId
            ? Requisition::query()
                ->with([
                    'department:id,name,code',
                    'releaser:id,name',
                    'reviewer:id,name',
                    'items.product:id,name,sku,unit_of_measure',
                ])
                ->find($lastSlipId)
            : null;

        $settings = SystemSetting::query()
            ->whereIn('key', ['school_name', 'school_logo', 'receipt_header'])
            ->pluck('value', 'key');

        return Inertia::render('staff/requisitions/index', [
            'canRelease' => $canRelease,
            'canEncode' => $canEncode,
            'releasable' => $releasable,
            'myEncoded' => $myEncoded,
            'myReleased' => $myReleased,
            'filters' => [
                'search' => $search,
                'department_id' => $departmentId,
            ],
            'lastSlip' => $lastSlip,
            'departments' => ($canEncode || $canRelease)
                ? Department::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'code'])
                : [],
            'officeSupplies' => $canEncode
                ? Product::query()
                    ->where('is_active', true)
                    ->where('product_type', ProductType::OFFICE_SUPPLY)
                    ->orderBy('name')
                    ->get(['id', 'sku', 'name', 'unit_of_measure', 'stock_quantity'])
                : [],
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? '',
            ],
        ]);
    }

    public function storeWalkIn(StoreWalkInRequisitionRequest $request, CreateRequisitionAction $action): RedirectResponse
    {
        $data = $request->validated();
        $department = Department::query()->findOrFail($data['department_id']);
        $req = $action->execute($department, $data, $request->user());

        return back()->with('success', "Walk-in request {$req->reference_number} encoded and queued for Head approval.");
    }

    public function release(
        ReleaseRequisitionRequest $request,
        Requisition $requisition,
        ReleaseRequisitionAction $action
    ): RedirectResponse {
        $released = $action->execute($requisition->id, $request->validated(), $request->user());

        return back()
            ->with('last_issuance_slip_id', $released->id)
            ->with('success', "Requisition {$released->reference_number} released. Stock deducted & Issuance Slip ready.");
    }
}
