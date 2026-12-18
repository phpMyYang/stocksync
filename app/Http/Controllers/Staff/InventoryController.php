<?php

namespace App\Http\Controllers\Staff;

use App\Actions\Inventory\RecordStockInAction;
use App\Actions\Inventory\SubmitStockAdjustmentAction;
use App\Enums\AdjustmentType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreStockAdjustmentRequest;
use App\Http\Requests\Inventory\StoreStockInRequest;
use App\Models\Product;
use App\Models\StockAdjustment;
use App\Models\StockMovement;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString();

        $products = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->when($search !== '', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('sku', 'like', "%{$search}%")
                    ->orWhere('barcode', 'like', "%{$search}%");
            })
            ->orderByRaw('CASE WHEN stock_quantity <= min_stock_level THEN 0 ELSE 1 END')
            ->orderBy('name')
            ->limit(100)
            ->get(['id', 'category_id', 'sku', 'barcode', 'name', 'product_type', 'unit_of_measure', 'stock_quantity', 'min_stock_level', 'cost_price']);

        $myMovements = StockMovement::query()
            ->with(['product:id,name,sku', 'supplier:id,name'])
            ->where('performed_by', $request->user()->id)
            ->latest()
            ->limit(15)
            ->get();

        $myAdjustments = StockAdjustment::query()
            ->with(['product:id,name,sku', 'reviewer:id,name'])
            ->where('requested_by', $request->user()->id)
            ->latest()
            ->limit(15)
            ->get();

        return Inertia::render('staff/stock-in/index', [
            'products' => $products,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'adjustmentTypes' => collect(AdjustmentType::cases())->map(fn ($t) => [
                'value' => $t->value,
                'label' => str_replace('_', ' ', ucwords($t->value, '_')),
            ]),
            'myMovements' => $myMovements,
            'myAdjustments' => $myAdjustments,
            'search' => $search,
        ]);
    }

    public function stockIn(StoreStockInRequest $request, RecordStockInAction $action): RedirectResponse
    {
        $movement = $action->execute($request->validated(), $request->user());

        return back()->with('success', "Delivery encoded (+{$movement->quantity_change}). Current stock: {$movement->balance_after}.");
    }

    public function requestAdjustment(StoreStockAdjustmentRequest $request, SubmitStockAdjustmentAction $action): RedirectResponse
    {
        $adj = $action->execute($request->validated(), $request->user());

        return back()->with('info', "Adjustment request {$adj->reference_number} sent to Head for approval.");
    }
}
