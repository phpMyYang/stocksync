<?php

namespace App\Http\Controllers\Staff;

use App\Enums\PosSaleStatus;
use App\Http\Controllers\Controller;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\SystemSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ShiftLogController extends Controller
{
    public function index(Request $request): Response
    {
        $userId = $request->user()->id;

        $shifts = PosShift::query()
            ->with('verifier:id,name')
            ->withCount('sales')
            ->where('user_id', $userId)
            ->latest('opened_at')
            ->limit(20)
            ->get();

        $sales = PosSale::query()
            ->with(['items.product:id,name,sku,unit_of_measure', 'shift:id,shift_number', 'cashier:id,name'])
            ->where('cashier_id', $userId)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $todaySales = (float) PosSale::query()
            ->where('cashier_id', $userId)
            ->where('status', PosSaleStatus::COMPLETED)
            ->whereDate('created_at', today())
            ->sum('total_amount');

        $todayCount = PosSale::query()
            ->where('cashier_id', $userId)
            ->where('status', PosSaleStatus::COMPLETED)
            ->whereDate('created_at', today())
            ->count();

        $settings = SystemSetting::query()
            ->whereIn('key', ['school_name', 'school_logo', 'receipt_header', 'receipt_footer'])
            ->pluck('value', 'key');

        return Inertia::render('staff/shifts/index', [
            'shifts' => $shifts,
            'sales' => $sales,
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
