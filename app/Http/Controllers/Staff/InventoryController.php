<?php

namespace App\Http\Controllers\Staff;

use App\Actions\Inventory\RecordStockInAction;
use App\Actions\Inventory\SubmitStockAdjustmentAction;
use App\Enums\AdjustmentType;
use App\Enums\StockMovementType;
use App\Http\Controllers\Controller;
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

class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim($request->string('search')->toString());
        $lowStockOnly = $request->boolean('low_stock_only');
        $like = $search !== '' ? '%'.addcslashes($search, '%_\\').'%' : null;

        $productOptions = Product::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'sku', 'name', 'stock_quantity', 'cost_price']);

        $products = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->when($lowStockOnly, fn ($q) => $q->whereColumn('stock_quantity', '<=', 'min_stock_level'))
            ->when($like !== null, function ($q) use ($like) {
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('sku', 'like', $like)
                        ->orWhere('barcode', 'like', $like);
                });
            })
            ->orderByRaw('CASE WHEN stock_quantity <= min_stock_level THEN 0 ELSE 1 END')
            ->orderBy('name')
            ->paginate(
                PerPage::resolve($request, 10, 'products_per_page'),
                ['id', 'category_id', 'sku', 'barcode', 'name', 'product_type', 'unit_of_measure', 'stock_quantity', 'min_stock_level', 'cost_price'],
                'products_page'
            )
            ->withQueryString();

        $myMovements = StockMovement::query()
            ->with(['product:id,name,sku', 'supplier:id,name'])
            ->where('performed_by', $request->user()->id)
            ->where('movement_type', StockMovementType::STOCK_IN)
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'movements_per_page'), ['*'], 'movements_page')
            ->withQueryString();

        $myAdjustments = StockAdjustment::query()
            ->with(['product:id,name,sku', 'reviewer:id,name'])
            ->where('requested_by', $request->user()->id)
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'adjustments_per_page'), ['*'], 'adjustments_page')
            ->withQueryString();

        return Inertia::render('staff/stock-in/index', [
            'productOptions' => $productOptions,
            'products' => $products,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'adjustmentTypes' => collect(AdjustmentType::cases())->map(fn ($t) => [
                'value' => $t->value,
                'label' => str_replace('_', ' ', ucwords($t->value, '_')),
            ]),
            'myMovements' => $myMovements,
            'myAdjustments' => $myAdjustments,
            'search' => $search,
            'lowStockOnly' => $lowStockOnly,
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
