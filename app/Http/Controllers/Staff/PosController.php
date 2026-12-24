<?php

namespace App\Http\Controllers\Staff;

use App\Actions\Pos\ClosePosShiftAction;
use App\Actions\Pos\OpenPosShiftAction;
use App\Actions\Pos\ProcessPosSaleAction;
use App\Actions\Pos\VoidPosSaleAction;
use App\Enums\AdjustmentStatus;
use App\Enums\PosShiftStatus;
use App\Enums\ProductType;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Pos\StorePosSaleRequest;
use App\Http\Requests\Pos\VoidPosSaleRequest;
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
use Inertia\Inertia;
use Inertia\Response;

class PosController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $search = trim($request->string('search')->toString());

        $activeShift = PosShift::query()
            ->where('user_id', $user->id)
            ->where('status', PosShiftStatus::OPEN)
            ->first();

        $products = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->where('product_type', ProductType::SCHOOL_SUPPLY_SALE)
            ->when($search !== '', function ($q) use ($search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhere('barcode', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->get(['id', 'category_id', 'sku', 'barcode', 'name', 'image_path', 'unit_of_measure', 'selling_price', 'stock_quantity']);

        $shiftSales = $activeShift
            ? PosSale::query()
                ->with(['items.product:id,name,sku,unit_of_measure', 'voidRequests:id,pos_sale_id,status'])
                ->where('pos_shift_id', $activeShift->id)
                ->latest()
                ->paginate(PerPage::resolve($request, 10, 'sales_per_page'), ['*'], 'sales_page')
                ->withQueryString()
            : null;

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
            'products' => $products,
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

        $pendingExists = PosVoidRequest::query()
            ->where('pos_sale_id', $sale->id)
            ->where('status', AdjustmentStatus::PENDING)
            ->exists();

        if ($pendingExists) {
            return back()->with('error', 'A pending void request already exists for this receipt.');
        }

        $voidReq = PosVoidRequest::create([
            'pos_sale_id' => $sale->id,
            'requested_by' => $request->user()->id,
            'reason' => $data['reason'],
            'status' => AdjustmentStatus::PENDING,
        ]);

        AuditLogger::log(
            'pos',
            'void_requested',
            "Submitted POS void approval request for receipt {$sale->receipt_number}.",
            $voidReq,
            ['reason' => $data['reason']]
        );

        RealtimeBroadcaster::notifyHead(
            type: 'pos.void_requested',
            title: 'POS Void Request',
            message: "{$request->user()->name} requested a void for {$sale->receipt_number} (₱".number_format((float) $sale->total_amount, 2).').',
            severity: 'warning',
            meta: ['receipt_number' => $sale->receipt_number]
        );

        return back()->with('info', "Void request for {$sale->receipt_number} sent to Head for approval.");
    }
}
