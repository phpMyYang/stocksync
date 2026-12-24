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
                ->latest('reviewed_at')
                ->paginate(PerPage::resolve($request, 10, 'releasable_per_page'), ['*'], 'releasable_page')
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
            ->pluck('value', 'key');

        return Inertia::render('staff/requisitions/index', [
            'canRelease' => $canRelease,
            'canEncode' => $canEncode,
            'releasable' => $releasable,
            'myReleased' => $myReleased,
            'lastSlip' => $lastSlip,
            'departments' => $canEncode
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
                'receipt_footer' => $settings['receipt_footer'] ?? '',
                'school_address' => $settings['school_address'] ?? '',
                'school_mobile' => $settings['school_mobile'] ?? '',
                'school_telephone' => $settings['school_telephone'] ?? '',
                'school_email' => $settings['school_email'] ?? '',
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
