<?php

namespace App\Http\Controllers\Staff;

use App\Enums\PosSaleStatus;
use App\Http\Controllers\Controller;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\SystemSetting;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ShiftLogController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = $request->user()->id;

        $shiftSearch = trim($request->string('shift_search')->toString());
        $shiftStatus = trim($request->string('shift_status')->toString());
        $saleSearch = trim($request->string('sale_search')->toString());
        $saleStatus = trim($request->string('sale_status')->toString());

        $shiftLike = $shiftSearch !== '' ? '%'.addcslashes($shiftSearch, '%_\\').'%' : null;
        $saleLike = $saleSearch !== '' ? '%'.addcslashes($saleSearch, '%_\\').'%' : null;

        $shifts = PosShift::query()
            ->with('verifier:id,name')
            ->withCount('sales')
            ->where('user_id', $userId)
            ->when($shiftLike !== null, function ($q) use ($shiftLike) {
                $q->where(function ($sub) use ($shiftLike) {
                    $sub->where('shift_number', 'like', $shiftLike)
                        ->orWhere('notes', 'like', $shiftLike);
                });
            })
            ->when(
                in_array($shiftStatus, ['open', 'closed', 'verified'], true),
                fn ($q) => $q->where('status', $shiftStatus)
            )
            ->latest('opened_at')
            ->paginate(PerPage::resolve($request, 10, 'shifts_per_page'), ['*'], 'shifts_page')
            ->withQueryString();

        $sales = PosSale::query()
            ->with(['items.product:id,name,sku,unit_of_measure', 'shift:id,shift_number', 'cashier:id,name'])
            ->where('cashier_id', $userId)
            ->when($saleLike !== null, function ($q) use ($saleLike) {
                $q->where(function ($sub) use ($saleLike) {
                    $sub->where('receipt_number', 'like', $saleLike)
                        ->orWhere('customer_name', 'like', $saleLike)
                        ->orWhereHas('shift', fn ($sq) => $sq->where('shift_number', 'like', $saleLike));
                });
            })
            ->when(
                in_array($saleStatus, ['completed', 'voided'], true),
                fn ($q) => $q->where('status', $saleStatus)
            )
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'sales_per_page'), ['*'], 'sales_page')
            ->withQueryString();

        $todaySales = (float) PosSale::query()
            ->where('cashier_id', $userId)
            ->where('status', PosSaleStatus::COMPLETED)
            ->whereBetween('created_at', PhDate::todayRange())
            ->sum('total_amount');

        $todayCount = PosSale::query()
            ->where('cashier_id', $userId)
            ->where('status', PosSaleStatus::COMPLETED)
            ->whereBetween('created_at', PhDate::todayRange())
            ->count();

        $settings = SystemSetting::query()
            ->whereIn('key', ['school_name', 'school_logo', 'receipt_header', 'receipt_footer'])
            ->pluck('value', 'key');

        return Inertia::render('staff/shifts/index', [
            'shifts' => $shifts,
            'sales' => $sales,
            'filters' => [
                'shift_search' => $shiftSearch,
                'shift_status' => $shiftStatus,
                'sale_search' => $saleSearch,
                'sale_status' => $saleStatus,
            ],
            'summary' => [
                'today_sales' => round($todaySales, 2),
                'today_count' => $todayCount,
            ],
            'branding' => [
                'school_name' => $settings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $settings['school_logo'] ?? null,
                'receipt_header' => $settings['receipt_header'] ?? '',
                'receipt_footer' => $settings['receipt_footer'] ?? '',
            ],
        ]);
    }
}
