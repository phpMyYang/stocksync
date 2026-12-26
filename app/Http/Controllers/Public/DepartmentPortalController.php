<?php

namespace App\Http\Controllers\Public;

use App\Actions\Requisition\CreateRequisitionAction;
use App\Enums\ProductType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Requisition\StorePublicRequisitionRequest;
use App\Models\Department;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\SystemSetting;
use App\Services\Requisition\DepartmentPinService;
use App\Support\PhDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DepartmentPortalController extends Controller
{
    public function index(Request $request, DepartmentPinService $pinService): Response
    {
        $trackRef = strtoupper(trim($request->string('ref')->toString()));
        $tracked = null;

        if ($trackRef !== '') {
            $tracked = Requisition::query()
                ->with(['department:id,name,code', 'items.product:id,name,unit_of_measure'])
                ->where('reference_number', $trackRef)
                ->first();
        }

        // Public portal intentionally exposes NO prices and NO exact stock counts
        $officeSupplies = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->where('product_type', ProductType::OFFICE_SUPPLY)
            ->orderBy('name')
            ->get(['id', 'category_id', 'name', 'unit_of_measure', 'stock_quantity', 'min_stock_level'])
            ->map(fn (Product $p) => [
                'id' => $p->id,
                'name' => $p->name,
                'category' => $p->category?->name ?? 'General',
                'unit_of_measure' => $p->unit_of_measure,
                'availability' => $p->stock_quantity <= 0
                    ? 'out_of_stock'
                    : ($p->stock_quantity <= $p->min_stock_level ? 'limited' : 'available'),
            ]);

        return Inertia::render('public/request-supplies', [
            'schoolName' => SystemSetting::where('key', 'school_name')->value('value') ?? 'StockSync Academy',
            'departments' => Department::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'code']),
            'supplies' => $officeSupplies,
            'turnstileEnabled' => $pinService->policy()['turnstile_enabled'],
            'submittedReference' => $request->session()->pull('portal_submitted_ref'),
            'trackedReference' => $trackRef,
            'trackedRequisition' => $tracked ? [
                'reference_number' => $tracked->reference_number,
                'department' => $tracked->department?->name,
                'requester_name' => $tracked->requester_name,
                'purpose' => $tracked->purpose,
                'status' => $tracked->status->value,
                'review_remarks' => $tracked->review_remarks,
                'created_at' => PhDate::dateTime($tracked->created_at),
                'reviewed_at' => PhDate::dateTime($tracked->reviewed_at),
                'released_at' => PhDate::dateTime($tracked->released_at),
                'received_by_name' => $tracked->received_by_name,
                'items' => $tracked->items->map(fn ($i) => [
                    'id' => $i->id,
                    'name' => $i->product?->name,
                    'unit' => $i->product?->unit_of_measure,
                    'requested_qty' => $i->requested_qty,
                    'approved_qty' => $i->approved_qty,
                    'released_qty' => $i->released_qty,
                ]),
            ] : null,
        ]);
    }

    public function store(
        StorePublicRequisitionRequest $request,
        DepartmentPinService $pinService,
        CreateRequisitionAction $action
    ): RedirectResponse {
        $data = $request->validated();
        $department = Department::query()->findOrFail($data['department_id']);

        $pinService->verifyOrFail($department, $data['access_pin'], 'access_pin', $request->ip());

        $requisition = $action->execute($department, $data);

        return redirect()
            ->route('portal.requisitions.index', ['ref' => $requisition->reference_number])
            ->with('portal_submitted_ref', $requisition->reference_number)
            ->with('success', "Request submitted! Tracking Reference: {$requisition->reference_number}");
    }
}
