<?php

namespace App\Http\Controllers\Staff;

use App\Actions\Pos\ClosePosShiftAction;
use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\StorePosSaleRequest;
use App\Http\Requests\Pos\VoidPosSaleRequest;
use App\Models\Category;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\SystemSetting;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Realtime\RealtimeBroadcaster;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $search = trim($request->string('search')->toString());
        $categoryId = trim($request->string('category_id')->toString());
        $like = $search !== '' ? '%'.addcslashes($search, '%_\\').'%' : null;

        $activeShift = PosShift::query()
            ->where('user_id', $user->id)
            ->where('status', PosShiftStatus::OPEN)
            ->first();

        $productCols = ['id', 'category_id', 'sku', 'barcode', 'name', 'image_path', 'unit_of_measure', 'selling_price', 'stock_quantity'];

        $products = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->where('product_type', ProductType::SCHOOL_SUPPLY_SALE)
            ->when($categoryId !== '', fn ($q) => $q->where('category_id', $categoryId))
            ->when($like !== null, function ($q) use ($like) {
                $q->where(function ($sub) use ($like) {
                    $sub->where('name', 'like', $like)
                        ->orWhere('sku', 'like', $like)
                        ->orWhere('barcode', 'like', $like);
                });
            })
            ->orderBy('name')
            ->get($productCols);

        // Full active POS catalog so USB barcode scan always resolves even under active search/category filters
        $scanCatalog = ($search === '' && $categoryId === '')
            ? $products
            : Product::query()
                ->with('category:id,name')
                ->where('is_active', true)
                ->where('product_type', ProductType::SCHOOL_SUPPLY_SALE)
                ->orderBy('name')
                ->get($productCols);

        $categories = Category::query()
            ->where('is_active', true)
            ->whereHas('products', fn ($q) => $q->where('is_active', true)->where('product_type', ProductType::SCHOOL_SUPPLY_SALE))
            ->orderBy('name')
            ->get(['id', 'name']);

        $shiftSales = $activeShift
            ? PosSale::query()
                ->with(['items.product:id,name,sku,unit_of_measure', 'voidRequests:id,pos_sale_id,status'])
                ->where('pos_shift_id', $activeShift->id)
                ->latest()
                ->paginate(PerPage::resolve($request, 10, 'sales_per_page'), ['*'], 'sales_page')
                ->withQueryString()
            : null;

        $shiftStats = $activeShift ? [
            'completed_count' => PosSale::query()
                ->where('pos_shift_id', $activeShift->id)
                ->where('status', PosSaleStatus::COMPLETED)
                ->count(),
            'voided_count' => PosSale::query()
                ->where('pos_shift_id', $activeShift->id)
                ->where('status', PosSaleStatus::VOIDED)
                ->count(),
            'pending_voids_count' => PosVoidRequest::query()
                ->where('status', AdjustmentStatus::PENDING)
                ->whereHas('sale', fn ($q) => $q->where('pos_shift_id', $activeShift->id))
                ->count(),
        ] : [
            'completed_count' => 0,
            'voided_count' => 0,
            'pending_voids_count' => 0,
        ];

        $heads = User::query()
            ->where('role', UserRole::HEAD)
            ->where('is_active', true)
            ->whereNotNull('override_pin')
            ->orderBy('name')
            ->get(['id', 'name']);

        $settings = SystemSetting::query()
            ->whereIn('key', ['school_name', 'school_logo', 'receipt_header', 'receipt_footer'])
            ->pluck('value', 'key');

        $lastReceiptId = $request->session()->pull('last_pos_sale_id');
        $lastReceipt = $lastReceiptId
            ? PosSale::query()
                ->with(['items.product:id,name,sku,unit_of_measure', 'cashier:id,name', 'shift:id,shift_number'])
                ->find($lastReceiptId)
            : null;

        return Inertia::render('staff/pos/index', [
            'activeShift' => $activeShift,
            'shiftStats' => $shiftStats,
            'products' => $products,
            'scanCatalog' => $scanCatalog,
            'categories' => $categories,
            'shiftSales' => $shiftSales,
            'heads' => $heads,
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? '',
                'receipt_footer' => $settings['receipt_footer'] ?? '',
            ],
            'lastReceipt' => $lastReceipt,
            'search' => $search,
            'categoryId' => $categoryId,
        ]);
    }

    public function openShift(Request $request, OpenPosShiftAction $action): RedirectResponse
    {
        $validated = $request->validate([
            'opening_cash' => ['required', 'numeric', 'min:0', 'max:1000000'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        $shift = $action->execute((float) $validated['opening_cash'], $request->user(), $validated['notes'] ?? null);

        return back()->with('success', "Shift {$shift->shift_number} opened.");
    }

    public function closeShift(Request $request, ClosePosShiftAction $action): RedirectResponse
    {
        $validated = $request->validate([
            'declared_cash' => ['required', 'numeric', 'min:0', 'max:10000000'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        $shift = $action->execute((float) $validated['declared_cash'], $validated['notes'] ?? null, $request->user());

        return back()->with('info', "Shift {$shift->shift_number} closed and submitted for Head remittance verification.");
    }

    public function checkout(StorePosSaleRequest $request, ProcessPosSaleAction $action): RedirectResponse
    {
        $sale = $action->execute($request->validated(), $request->user());

        return back()
            ->with('last_pos_sale_id', $sale->id)
            ->with('success', "Sale {$sale->receipt_number} completed. Change: ₱".number_format((float) $sale->change_amount, 2));
    }

    public function voidSale(VoidPosSaleRequest $request, PosSale $sale, VoidPosSaleAction $voidAction): RedirectResponse
    {
        if ($sale->cashier_id !== $request->user()->id) {
            abort(403, 'You can only request voids for your own sales.');
        }

        $sale->loadMissing('shift');
        if ($sale->shift && $sale->shift->status === PosShiftStatus::VERIFIED) {
            return back()->with('error', "Receipt {$sale->receipt_number} belongs to a verified shift and can no longer be voided.");
        }

        if ($sale->status !== PosSaleStatus::COMPLETED) {
            return back()->with('error', "Receipt {$sale->receipt_number} is already voided.");
        }

        $data = $request->validated();

        if ($data['mode'] === 'pin') {
            $voidAction->executeWithOverridePin(
                saleId: $sale->id,
                headId: $data['head_id'],
                overridePin: $data['override_pin'],
                reason: $data['reason'],
                requester: $request->user()
            );

            return back()->with('warning', "Receipt {$sale->receipt_number} voided via Head Override PIN. Stock restored.");
        }

        $voidResult = DB::transaction(function () use ($sale, $request, $data) {
            $lockedSale = PosSale::query()
                ->with('shift')
                ->whereKey($sale->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedSale->shift && $lockedSale->shift->status === PosShiftStatus::VERIFIED) {
                return ['error' => "Receipt {$lockedSale->receipt_number} belongs to a verified shift and can no longer be voided."];
            }

            if ($lockedSale->status !== PosSaleStatus::COMPLETED) {
                return ['error' => "Receipt {$lockedSale->receipt_number} is already voided."];
            }

            $pendingExists = PosVoidRequest::query()
                ->where('pos_sale_id', $lockedSale->id)
                ->where('status', AdjustmentStatus::PENDING)
                ->lockForUpdate()
                ->exists();

            if ($pendingExists) {
                return ['error' => 'A pending void request already exists for this receipt.'];
            }

            $created = PosVoidRequest::create([
                'pos_sale_id' => $lockedSale->id,
                'requested_by' => $request->user()->id,
                'reason' => $data['reason'],
                'status' => AdjustmentStatus::PENDING,
            ]);

            return ['record' => $created];
        });

        if (isset($voidResult['error'])) {
            return back()->with('error', $voidResult['error']);
        }

        /** @var PosVoidRequest $voidReq */
        $voidReq = $voidResult['record'];

        AuditLogger::log(
            'pos',
            'void_requested',
            "Submitted POS void approval request for receipt {$sale->receipt_number}.",
            $voidReq,
            ['reason' => $data['reason']]
        );

        RealtimeBroadcaster::notifyHead(
            type: 'pos.void_requested',
            title: 'POS Void Approval Request',
            message: "{$request->user()->name} requested a void for receipt {$sale->receipt_number} (₱".number_format((float) $sale->total_amount, 2).').',
            severity: 'warning',
            meta: ['receipt_number' => $sale->receipt_number, 'void_request_id' => $voidReq->id]
        );

        return back()->with('info', "Void request for {$sale->receipt_number} sent to Head for approval.");
    }
}
