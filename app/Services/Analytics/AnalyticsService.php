<?php

namespace App\Services\Analytics;

use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\PosSaleItem;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\StockAdjustment;
use App\Models\StudentClaim;
use App\Models\User;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Support\PhDate;

class AnalyticsService
{
    public function __construct(private readonly FreeSupplyProgressService $freeSupplyProgress) {}

    public function headDashboard(): array
    {
        $activeSy = SchoolYear::active();

        $todaySales = (float) PosSale::query()
            ->where('status', PosSaleStatus::COMPLETED)
            ->whereBetween('created_at', PhDate::todayRange())
            ->sum('total_amount');

        $monthSales = (float) PosSale::query()
            ->where('status', PosSaleStatus::COMPLETED)
            ->whereBetween('created_at', [now()->startOfMonth(), now()->endOfMonth()])
            ->sum('total_amount');

        $inventoryValuation = (float) Product::query()
            ->where('is_active', true)
            ->selectRaw('COALESCE(SUM(stock_quantity * cost_price), 0) as total_val')
            ->value('total_val');

        $lowStockItems = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->whereColumn('stock_quantity', '<=', 'min_stock_level')
            ->orderBy('stock_quantity')
            ->limit(8)
            ->get(['id', 'category_id', 'sku', 'name', 'stock_quantity', 'min_stock_level', 'unit_of_measure']);

        // 7-day POS sales trend
        $startDate = now()->subDays(6)->startOfDay();
        $dailyTotals = PosSale::query()
            ->where('status', PosSaleStatus::COMPLETED)
            ->where('created_at', '>=', $startDate)
            ->selectRaw('DATE(created_at) as sale_date, COALESCE(SUM(total_amount), 0) as revenue, COUNT(*) as tx_count')
            ->groupBy('sale_date')
            ->get()
            ->keyBy('sale_date');

        $salesTrend = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = now()->subDays($i);
            $key = $day->format('Y-m-d');
            $row = $dailyTotals->get($key);
            $salesTrend[] = [
                'date' => $day->format('M d'),
                'revenue' => round((float) ($row->revenue ?? 0), 2),
                'count' => (int) ($row->tx_count ?? 0),
            ];
        }

        // Top 5 selling school supplies (last 30 days)
        $topSelling = PosSaleItem::query()
            ->join('pos_sales', 'pos_sale_items.pos_sale_id', '=', 'pos_sales.id')
            ->join('products', 'pos_sale_items.product_id', '=', 'products.id')
            ->where('pos_sales.status', PosSaleStatus::COMPLETED->value)
            ->where('pos_sales.created_at', '>=', now()->subDays(30))
            ->groupBy('products.id', 'products.name', 'products.sku')
            ->selectRaw('products.name, products.sku, SUM(pos_sale_items.quantity) as total_qty, SUM(pos_sale_items.line_total) as total_sales')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get();

        // Top 5 requested office supplies (last 30 days)
        $topRequested = RequisitionItem::query()
            ->join('requisitions', 'requisition_items.requisition_id', '=', 'requisitions.id')
            ->join('products', 'requisition_items.product_id', '=', 'products.id')
            ->where('requisitions.created_at', '>=', now()->subDays(30))
            ->groupBy('products.id', 'products.name', 'products.sku')
            ->selectRaw('products.name, products.sku, SUM(requisition_items.requested_qty) as total_req, SUM(requisition_items.released_qty) as total_rel')
            ->orderByDesc('total_req')
            ->limit(5)
            ->get();

        // Active Free Supply Campaigns summary
        $campaigns = FreeSupplyCampaign::query()
            ->when($activeSy, fn ($q) => $q->where('school_year_id', $activeSy->id))
            ->where('is_active', true)
            ->limit(4)
            ->get()
            ->map(function (FreeSupplyCampaign $c) {
                $prog = $this->freeSupplyProgress->campaignSummary($c);

                return [
                    'id' => $c->id,
                    'name' => $c->name,
                    'claimed' => $prog['claimed'],
                    'partial' => $prog['partial'],
                    'total_eligible' => $prog['total_eligible'],
                    'completion_rate' => $prog['completion_rate'],
                ];
            });

        // Live Staff Activity Monitor
        $openShifts = PosShift::query()
            ->with('user:id,name')
            ->where('status', PosShiftStatus::OPEN)
            ->latest('opened_at')
            ->get(['id', 'shift_number', 'user_id', 'opened_at', 'expected_cash']);

        $staffActivity = ActivityLog::query()
            ->with('user:id,name,role')
            ->whereHas('user', fn ($q) => $q->where('role', UserRole::STAFF))
            ->latest()
            ->limit(50)
            ->get(['id', 'user_id', 'module', 'action', 'description', 'created_at']);

        return [
            'active_school_year' => $activeSy?->name ?? 'Not Set',
            'kpis' => [
                'today_sales' => round($todaySales, 2),
                'month_sales' => round($monthSales, 2),
                'inventory_valuation' => round($inventoryValuation, 2),
                'low_stock_count' => Product::where('is_active', true)->whereColumn('stock_quantity', '<=', 'min_stock_level')->count(),
                'pending_requisitions' => Requisition::where('status', RequisitionStatus::PENDING)->count(),
                'pending_adjustments' => StockAdjustment::where('status', AdjustmentStatus::PENDING)->count(),
                'pending_voids' => PosVoidRequest::where('status', AdjustmentStatus::PENDING)->count(),
                'unverified_shifts' => PosShift::where('status', PosShiftStatus::CLOSED)->count(),
            ],
            'sales_trend' => $salesTrend,
            'low_stock_items' => $lowStockItems,
            'top_selling' => $topSelling,
            'top_requested' => $topRequested,
            'campaigns' => $campaigns,
            'open_shifts' => $openShifts,
            'staff_activity' => $staffActivity,
        ];
    }

    public function staffDashboard(User $staff): array
    {
        $staff->loadMissing('staffPermissions');
        $perms = $staff->staffPermissions;

        $canPos = (bool) $perms?->can_access_pos;

        $activeShift = $canPos
            ? PosShift::query()
                ->where('user_id', $staff->id)
                ->where('status', PosShiftStatus::OPEN)
                ->first(['id', 'shift_number', 'opened_at', 'expected_cash'])
            : null;

        $myTodaySales = $canPos
            ? (float) PosSale::query()
                ->where('cashier_id', $staff->id)
                ->where('status', PosSaleStatus::COMPLETED)
                ->whereBetween('created_at', PhDate::todayRange())
                ->sum('total_amount')
            : 0.0;

        $myTodayTxCount = $canPos
            ? PosSale::query()
                ->where('cashier_id', $staff->id)
                ->where('status', PosSaleStatus::COMPLETED)
                ->whereBetween('created_at', PhDate::todayRange())
                ->count()
            : 0;

        $readyRequisitions = ($perms?->can_release_dept_requisitions)
            ? Requisition::whereIn('status', [
                RequisitionStatus::APPROVED,
                RequisitionStatus::PARTIALLY_APPROVED,
                RequisitionStatus::READY_FOR_PICKUP,
            ])->count()
            : 0;

        $myClaimsToday = ($perms?->can_release_free_supplies)
            ? StudentClaim::where('released_by', $staff->id)->whereBetween('claimed_at', PhDate::todayRange())->count()
            : 0;

        $lowStockCount = ($perms?->can_stock_in)
            ? Product::where('is_active', true)->whereColumn('stock_quantity', '<=', 'min_stock_level')->count()
            : 0;

        $recentActivity = ActivityLog::query()
            ->where('user_id', $staff->id)
            ->latest()
            ->limit(50)
            ->get(['id', 'module', 'action', 'description', 'created_at']);

        return [
            'active_shift' => $activeShift,
            'kpis' => [
                'today_sales' => round($myTodaySales, 2),
                'today_tx_count' => $myTodayTxCount,
                'ready_requisitions' => $readyRequisitions,
                'claims_today' => $myClaimsToday,
                'low_stock_count' => $lowStockCount,
            ],
            'recent_activity' => $recentActivity,
        ];
    }
}
