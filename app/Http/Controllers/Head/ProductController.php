<?php

namespace App\Http\Controllers\Head;

use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\StockMovementType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreProductRequest;
use App\Models\Category;
use App\Models\FreeSupplyCampaignItem;
use App\Models\Product;
use App\Models\RequisitionItem;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'category_id', 'product_type', 'stock_state']);

        $products = Product::query()
            ->with('category:id,name')
            ->when($filters['search'] ?? null, function ($q, $search) {
                $like = '%'.addcslashes(trim((string) $search), '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('sku', 'like', $like)
                        ->orWhere('barcode', 'like', $like);
                });
            })
            ->when($filters['category_id'] ?? null, fn ($q, $cat) => $q->where('category_id', $cat))
            ->when($filters['product_type'] ?? null, fn ($q, $type) => $q->where('product_type', $type))
            ->when(($filters['stock_state'] ?? null) === 'low', fn ($q) => $q->whereColumn('stock_quantity', '<=', 'min_stock_level')->where('stock_quantity', '>', 0))
            ->when(($filters['stock_state'] ?? null) === 'out', fn ($q) => $q->where('stock_quantity', '<=', 0))
            ->orderBy('name')
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        return Inertia::render('head/inventory/products', [
            'products' => $products,
            'categories' => Category::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'productTypes' => collect(ProductType::cases())->map(fn ($t) => [
                'value' => $t->value,
                'label' => str_replace('_', ' ', ucwords($t->value, '_')),
            ]),
            'filters' => $filters,
            'stats' => [
                'total' => Product::count(),
                'low_stock' => Product::whereColumn('stock_quantity', '<=', 'min_stock_level')->where('stock_quantity', '>', 0)->count(),
                'out_of_stock' => Product::where('stock_quantity', '<=', 0)->count(),
            ],
        ]);
    }

    public function store(StoreProductRequest $request, StockLedgerService $ledger): RedirectResponse
    {
        $data = $request->validated();
        $initialStock = (int) ($data['initial_stock'] ?? 0);
        $imagePath = $request->hasFile('image')
            ? $request->file('image')->store('products', 'public')
            : null;

        $barcode = ! empty($data['barcode'])
            ? trim($data['barcode'])
            : 'SS'.strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $data['sku']));

        $product = DB::transaction(function () use ($data, $imagePath, $barcode, $initialStock, $ledger, $request) {
            $product = Product::create([
                'category_id' => $data['category_id'],
                'sku' => strtoupper(trim($data['sku'])),
                'barcode' => $barcode,
                'name' => $data['name'],
                'description' => $data['description'] ?? null,
                'image_path' => $imagePath,
                'product_type' => $data['product_type'],
                'unit_of_measure' => $data['unit_of_measure'],
                'cost_price' => $data['cost_price'],
                'selling_price' => $data['selling_price'],
                'stock_quantity' => 0,
                'min_stock_level' => $data['min_stock_level'],
                'is_active' => (bool) ($data['is_active'] ?? true),
            ]);

            if ($initialStock > 0) {
                $ledger->record(
                    productId: $product->id,
                    type: StockMovementType::STOCK_IN,
                    quantityChange: $initialStock,
                    actor: $request->user(),
                    unitCost: (float) $data['cost_price'],
                    referenceNumber: $ledger->generateReference('INIT'),
                    reference: $product,
                    remarks: 'Initial opening stock on product creation'
                );
            }

            AuditLogger::log('inventory', 'created_product', "Created product {$product->name} ({$product->sku}).", $product);

            return $product;
        });

        return back()->with('success', "Product '{$product->name}' added to Master Catalog.");
    }

    public function update(StoreProductRequest $request, Product $product): RedirectResponse
    {
        $data = $request->validated();

        if ($request->hasFile('image')) {
            if ($product->image_path) {
                Storage::disk('public')->delete($product->image_path);
            }
            $product->image_path = $request->file('image')->store('products', 'public');
        } elseif ($request->boolean('remove_image') && $product->image_path) {
            Storage::disk('public')->delete($product->image_path);
            $product->image_path = null;
        }

        $product->fill([
            'category_id' => $data['category_id'],
            'sku' => strtoupper(trim($data['sku'])),
            'barcode' => ! empty($data['barcode']) ? trim($data['barcode']) : $product->barcode,
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'product_type' => $data['product_type'],
            'unit_of_measure' => $data['unit_of_measure'],
            'cost_price' => $data['cost_price'],
            'selling_price' => $data['selling_price'],
            'min_stock_level' => $data['min_stock_level'],
            'is_active' => (bool) ($data['is_active'] ?? $product->is_active),
        ])->save();

        AuditLogger::log('inventory', 'updated_product', "Updated product {$product->name} ({$product->sku}).", $product);

        return back()->with('success', "Product '{$product->name}' updated.");
    }

    public function destroy(Product $product): RedirectResponse
    {
        if ($this->productHasActiveOperationalLinks([$product->id])) {
            return back()->with(
                'error',
                "Cannot archive '{$product->name}' because it is linked to an active requisition or active free-supply campaign."
            );
        }

        $product->delete();
        AuditLogger::log('inventory', 'deleted_product', "Moved product {$product->name} ({$product->sku}) to Recycle Bin.", $product);

        return back()->with('warning', "Product '{$product->name}' moved to Recycle Bin.");
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:100'],
            'ids.*' => ['uuid', 'exists:products,id'],
        ]);

        $blockedIds = $this->findBlockedProductIds($validated['ids']);
        $archivableIds = array_values(array_diff($validated['ids'], $blockedIds));

        if ($archivableIds === []) {
            return back()->with(
                'error',
                'Selected products cannot be archived because they are linked to active requisitions or active free-supply campaigns.'
            );
        }

        $count = DB::transaction(function () use ($archivableIds) {
            $items = Product::query()->whereIn('id', $archivableIds)->get();
            foreach ($items as $item) {
                $item->delete();
            }

            return $items->count();
        });

        $skipped = count($blockedIds);
        AuditLogger::log(
            'inventory',
            'bulk_deleted_products',
            "Moved {$count} ".Str::plural('product', $count).' to Recycle Bin'.($skipped > 0 ? " ({$skipped} skipped due to active links)." : '.'),
            null,
            ['count' => $count, 'skipped' => $skipped]
        );

        $msg = "{$count} ".Str::plural('product', $count).' moved to Recycle Bin.';
        if ($skipped > 0) {
            $msg .= " Skipped {$skipped} linked to active requisitions or campaigns.";
        }

        return back()->with('warning', $msg);
    }

    /**
     * @param  array<int, string>  $productIds
     */
    private function productHasActiveOperationalLinks(array $productIds): bool
    {
        return $this->findBlockedProductIds($productIds) !== [];
    }

    /**
     * @param  array<int, string>  $productIds
     * @return array<int, string>
     */
    private function findBlockedProductIds(array $productIds): array
    {
        $inActiveReqs = RequisitionItem::query()
            ->whereIn('product_id', $productIds)
            ->whereHas('requisition', fn ($q) => $q->whereIn('status', [
                RequisitionStatus::PENDING,
                RequisitionStatus::APPROVED,
                RequisitionStatus::PARTIALLY_APPROVED,
                RequisitionStatus::READY_FOR_PICKUP,
            ]))
            ->pluck('product_id')
            ->all();

        $inActiveCampaigns = FreeSupplyCampaignItem::query()
            ->whereIn('product_id', $productIds)
            ->whereHas('campaign', fn ($q) => $q->where('is_active', true))
            ->pluck('product_id')
            ->all();

        return array_values(array_unique([...$inActiveReqs, ...$inActiveCampaigns]));
    }

    public function barcodes(Request $request): Response
    {
        $search = trim($request->string('search')->toString());

        $products = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->when($search !== '', function ($q) use ($search) {
                $like = '%'.addcslashes($search, '%_\\').'%';
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('sku', 'like', $like)
                        ->orWhere('barcode', 'like', $like);
                });
            })
            ->orderBy('name')
            ->get(['id', 'category_id', 'sku', 'barcode', 'name', 'selling_price', 'product_type', 'unit_of_measure']);

        return Inertia::render('head/inventory/barcodes', [
            'products' => $products,
            'search' => $search,
        ]);
    }
}
