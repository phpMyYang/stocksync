<?php

namespace App\Services\Analytics;

use App\Enums\PosSaleStatus;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\StockMovement;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Support\PhDate;

class ReportExportService
{
    public function __construct(private readonly FreeSupplyProgressService $freeSupplyProgress) {}

    public function build(
        string $type,
        string $dateFrom,
        string $dateTo,
        ?string $schoolYearId = null,
        bool $forExport = false
    ): array {
        $from = $dateFrom.' 00:00:00';
        $to = $dateTo.' 23:59:59';

        return match ($type) {
            'inventory' => $this->inventoryReport(),
            'ledger' => $this->ledgerReport($from, $to, $schoolYearId, $forExport),
            'requisitions' => $this->requisitionsReport($from, $to, $schoolYearId),
            'free_supplies' => $this->freeSuppliesReport($schoolYearId),
            default => $this->posSalesReport($from, $to, $schoolYearId),
        };
    }

    private function posSalesReport(string $from, string $to, ?string $syId): array
    {
        $sales = PosSale::query()
            ->with(['cashier:id,name', 'shift:id,shift_number'])
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('created_at', [$from, $to])
            ->latest()
            ->get();

        $completed = $sales->where('status', PosSaleStatus::COMPLETED);
        $voided = $sales->where('status', PosSaleStatus::VOIDED);

        $shifts = PosShift::query()
            ->with(['user:id,name'])
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('opened_at', [$from, $to])
            ->latest('opened_at')
            ->get();

        return [
            'title' => 'POS Sales & Cash Remittance Report',
            'summary' => [
                'Completed Sales' => '₱'.number_format((float) $completed->sum('total_amount'), 2),
                'Transactions' => (string) $completed->count(),
                'Voided Receipts' => (string) $voided->count(),
                'Shifts Audited' => (string) $shifts->count(),
            ],
            'columns' => ['Date', 'Receipt #', 'Shift #', 'Cashier', 'Customer', 'Status', 'Total (₱)'],
            'rows' => $sales->map(fn (PosSale $s) => [
                PhDate::dateTime($s->created_at),
                $s->receipt_number,
                $s->shift?->shift_number ?? '-',
                $s->cashier?->name ?? '-',
                $s->customer_name ?? 'Walk-in',
                strtoupper($s->status->value),
                number_format((float) $s->total_amount, 2),
            ])->values()->all(),
        ];
    }

    private function inventoryReport(): array
    {
        $products = Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        $totalValue = $products->sum(fn (Product $p) => (int) $p->stock_quantity * (float) $p->cost_price);
        $lowCount = $products->filter(fn (Product $p) => $p->stock_quantity <= $p->min_stock_level)->count();

        return [
            'title' => 'Inventory Valuation & Low-Stock Report',
            'summary' => [
                'Active SKUs' => (string) $products->count(),
                'Total Units On-Hand' => (string) $products->sum('stock_quantity'),
                'Total Cost Valuation' => '₱'.number_format((float) $totalValue, 2),
                'Low / Out of Stock' => (string) $lowCount,
            ],
            'columns' => ['SKU', 'Product', 'Category', 'Type', 'On-Hand', 'Min Level', 'Unit Cost (₱)', 'Valuation (₱)'],
            'rows' => $products->map(fn (Product $p) => [
                $p->sku,
                $p->name,
                $p->category?->name ?? '-',
                str_replace('_', ' ', ucwords($p->product_type->value, '_')),
                (string) $p->stock_quantity,
                (string) $p->min_stock_level,
                number_format((float) $p->cost_price, 2),
                number_format((int) $p->stock_quantity * (float) $p->cost_price, 2),
            ])->values()->all(),
        ];
    }

    private function ledgerReport(string $from, string $to, ?string $syId, bool $forExport = false): array
    {
        $baseQuery = StockMovement::query()
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('created_at', [$from, $to]);

        $totalMatching = (clone $baseQuery)->count();
        $totalIn = (int) (clone $baseQuery)->where('quantity_change', '>', 0)->sum('quantity_change');
        $totalOut = (int) (clone $baseQuery)->where('quantity_change', '<', 0)->sum('quantity_change');

        $query = $baseQuery
            ->with(['product:id,name,sku', 'performer:id,name'])
            ->latest();

        if (! $forExport) {
            $query->limit(500);
        }

        $movements = $query->get();

        return [
            'title' => 'Stock Movement Ledger Report',
            'summary' => [
                'Movements Shown' => $totalMatching > $movements->count()
                    ? "{$movements->count()} of {$totalMatching}"
                    : (string) $movements->count(),
                'Total In (+)' => '+'.$totalIn,
                'Total Out (-)' => (string) $totalOut,
            ],
            'columns' => ['Date', 'Ref #', 'SKU', 'Product', 'Type', 'Change', 'Before', 'After', 'Actor'],
            'rows' => $movements->map(fn (StockMovement $m) => [
                PhDate::dateTime($m->created_at),
                $m->reference_number ?? '-',
                $m->product?->sku ?? '-',
                $m->product?->name ?? '-',
                strtoupper($m->movement_type->value),
                $m->quantity_change > 0 ? "+{$m->quantity_change}" : (string) $m->quantity_change,
                (string) $m->balance_before,
                (string) $m->balance_after,
                $m->performer?->name ?? 'System',
            ])->values()->all(),
        ];
    }

    private function requisitionsReport(string $from, string $to, ?string $syId): array
    {
        $reqs = Requisition::query()
            ->with(['department:id,name,code', 'items'])
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('created_at', [$from, $to])
            ->latest()
            ->get();

        return [
            'title' => 'Department Requisition & Issuance Report',
            'summary' => [
                'Total Requests' => (string) $reqs->count(),
                'Released' => (string) $reqs->where('status.value', 'released')->count(),
                'Pending' => (string) $reqs->where('status.value', 'pending')->count(),
                'Total Qty Released' => (string) $reqs->sum(fn (Requisition $r) => $r->items->sum('released_qty')),
            ],
            'columns' => ['Date', 'Ref #', 'Department', 'Requester', 'Status', 'Req Qty', 'Appr Qty', 'Rel Qty', 'Received By'],
            'rows' => $reqs->map(fn (Requisition $r) => [
                PhDate::dateTime($r->created_at),
                $r->reference_number,
                "{$r->department?->code} - {$r->department?->name}",
                $r->requester_name,
                strtoupper(str_replace('_', ' ', $r->status->value)),
                (string) $r->items->sum('requested_qty'),
                (string) $r->items->sum('approved_qty'),
                (string) $r->items->sum('released_qty'),
                $r->received_by_name ?? '-',
            ])->values()->all(),
        ];
    }

    private function freeSuppliesReport(?string $syId): array
    {
        $campaigns = FreeSupplyCampaign::query()
            ->with('schoolYear:id,name')
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->latest()
            ->get();

        $rows = [];
        $totalEligible = 0;
        $totalClaimed = 0;
        $totalPartial = 0;

        foreach ($campaigns as $c) {
            $prog = $this->freeSupplyProgress->campaignSummary($c);
            $totalEligible += $prog['total_eligible'];
            $totalClaimed += $prog['claimed'];
            $totalPartial += $prog['partial'];

            $rows[] = [
                $c->name,
                $c->schoolYear?->name ?? '-',
                $c->target_grade_level ?: 'All Grades',
                (string) $prog['total_eligible'],
                (string) $prog['claimed'],
                (string) $prog['partial'],
                (string) $prog['unclaimed'],
                $prog['completion_rate'].'%',
            ];
        }

        return [
            'title' => 'Free Student Supplies Distribution Report',
            'summary' => [
                'Campaigns' => (string) $campaigns->count(),
                'Total Eligible Slots' => (string) $totalEligible,
                'Fully Claimed' => (string) $totalClaimed,
                'Partial Claims' => (string) $totalPartial,
            ],
            'columns' => ['Campaign', 'School Year', 'Target Grade', 'Eligible', 'Claimed', 'Partial', 'Unclaimed', 'Completion'],
            'rows' => $rows,
        ];
    }
}
