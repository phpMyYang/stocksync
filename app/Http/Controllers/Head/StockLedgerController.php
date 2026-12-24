<?php

namespace App\Http\Controllers\Head;

use App\Actions\Inventory\RecordStockInAction;
use App\Actions\Inventory\ReviewStockAdjustmentAction;
use App\Actions\Inventory\SubmitStockAdjustmentAction;
use App\Enums\AdjustmentType;
use App\Enums\StockMovementType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\ReviewStockAdjustmentRequest;
use App\Http\Requests\Inventory\StoreStockAdjustmentRequest;
use App\Http\Requests\Inventory\StoreStockInRequest;
use App\Models\Product;
use App\Models\StockAdjustment;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StockLedgerController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['product_id', 'movement_type', 'search']);

        $movements = StockMovement::query()
            ->with(['product:id,name,sku,unit_of_measure', 'supplier:id,name', 'performer:id,name'])
            ->when($filters['product_id'] ?? null, fn ($q, $pid) => $q->where('product_id', $pid))
            ->when($filters['movement_type'] ?? null, fn ($q, $type) => $q->where('movement_type', $type))
            ->when($filters['search'] ?? null, function ($q, $search) {
                $like = '%'.addcslashes(trim((string) $search), '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('reference_number', 'like', $like)
                        ->orWhere('remarks', 'like', $like);
                });
            })
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        return Inertia::render('head/inventory/ledger', [
            'movements' => $movements,
            'products' => Product::query()->orderBy('name')->get(['id', 'sku', 'name', 'stock_quantity', 'cost_price', 'unit_of_measure']),
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'movementTypes' => collect(StockMovementType::cases())->map(fn ($t) => [
                'value' => $t->value,
                'label' => str_replace('_', ' ', ucwords($t->value, '_')),
            ]),
            'filters' => $filters,
        ]);
    }

    public function stockIn(StoreStockInRequest $request, RecordStockInAction $action): RedirectResponse
    {
        $movement = $action->execute($request->validated(), $request->user());

        return back()->with('success', "Stock-In recorded (+{$movement->quantity_change}). New balance: {$movement->balance_after}.");
    }

    public function adjustments(Request $request): Response
    {
        $status = $request->string('status', 'all')->toString();
        $search = trim($request->string('search')->toString());
        $adjustmentType = $request->string('adjustment_type')->toString();

        $adjustments = StockAdjustment::query()
            ->with(['product:id,name,sku,stock_quantity', 'requester:id,name,role', 'reviewer:id,name'])
            ->when($status !== 'all', fn ($q) => $q->where('status', $status))
            ->when($adjustmentType !== '', fn ($q) => $q->where('adjustment_type', $adjustmentType))
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.addcslashes($search, '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('reference_number', 'like', $like)
                        ->orWhere('reason', 'like', $like)
                        ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', $like)->orWhere('sku', 'like', $like))
                        ->orWhereHas('requester', fn ($rq) => $rq->where('name', 'like', $like));
                });
            })
            ->latest()
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        return Inertia::render('head/inventory/adjustments', [
            'adjustments' => $adjustments,
            'products' => Product::query()->orderBy('name')->get(['id', 'sku', 'name', 'stock_quantity', 'unit_of_measure']),
            'adjustmentTypes' => collect(AdjustmentType::cases())->map(fn ($t) => [
                'value' => $t->value,
                'label' => str_replace('_', ' ', ucwords($t->value, '_')),
            ]),
            'selectedStatus' => $status,
            'filters' => [
                'status' => $status,
                'search' => $search,
                'adjustment_type' => $adjustmentType,
            ],
        ]);
    }

    public function storeAdjustment(StoreStockAdjustmentRequest $request, SubmitStockAdjustmentAction $action): RedirectResponse
    {
        $adj = $action->execute($request->validated(), $request->user());

        return back()->with('info', "Adjustment {$adj->reference_number} submitted for review.");
    }

    public function reviewAdjustment(
        ReviewStockAdjustmentRequest $request,
        StockAdjustment $adjustment,
        ReviewStockAdjustmentAction $action
    ): RedirectResponse {
        $data = $request->validated();
        $result = $action->execute($adjustment->id, $data['decision'], $data['review_remarks'] ?? null, $request->user());

        return back()->with(
            $data['decision'] === 'approve' ? 'success' : 'warning',
            "Adjustment {$result->reference_number} has been {$result->status->value}."
        );
    }
}
