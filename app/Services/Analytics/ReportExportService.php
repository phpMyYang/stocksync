<?php

namespace App\Services\Analytics;

use App\Enums\PosSaleStatus;
use App\Enums\RequisitionStatus;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\StockMovement;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Support\CsvSanitizer;
use App\Support\PhDate;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class ReportExportService
{
    public const PREVIEW_LIMIT = 500;

    public const EXPORT_CHUNK_SIZE = 500;

    public function __construct(private readonly FreeSupplyProgressService $freeSupplyProgress) {}

    public function titleFor(string $type): string
    {
        return match ($type) {
            'inventory' => 'Inventory Valuation & Low-Stock Report',
            'ledger' => 'Stock Movement Ledger Report',
            'requisitions' => 'Department Requisition & Issuance Report',
            'free_supplies' => 'Free Student Supplies Distribution Report',
            default => 'POS Sales & Cash Remittance Report',
        };
    }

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
            'inventory' => $this->inventoryReport($forExport),
            'ledger' => $this->ledgerReport($from, $to, $schoolYearId, $forExport),
            'requisitions' => $this->requisitionsReport($from, $to, $schoolYearId, $forExport),
            'free_supplies' => $this->freeSuppliesReport($schoolYearId),
            default => $this->posSalesReport($from, $to, $schoolYearId, $forExport),
        };
    }

    /**
     * Stream report rows in constant memory directly to an open output stream.
     *
     * @param  resource  $output
     */
    public function streamCsv(
        string $type,
        string $dateFrom,
        string $dateTo,
        ?string $schoolYearId,
        $output
    ): void {
        $from = $dateFrom.' 00:00:00';
        $to = $dateTo.' 23:59:59';

        CsvSanitizer::writeBom($output);

        match ($type) {
            'inventory' => $this->streamInventoryCsv($output),
            'ledger' => $this->streamLedgerCsv($from, $to, $schoolYearId, $output),
            'requisitions' => $this->streamRequisitionsCsv($from, $to, $schoolYearId, $output),
            'free_supplies' => $this->streamFreeSuppliesCsv($schoolYearId, $output),
            default => $this->streamPosSalesCsv($from, $to, $schoolYearId, $output),
        };
    }

    private function posSalesQuery(string $from, string $to, ?string $syId): Builder
    {
        return PosSale::query()
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('created_at', [$from, $to]);
    }

    private function posSalesReport(string $from, string $to, ?string $syId, bool $forExport = false): array
    {
        $baseQuery = $this->posSalesQuery($from, $to, $syId);

        $agg = (clone $baseQuery)
            ->selectRaw(
                'COALESCE(SUM(CASE WHEN status = ? THEN total_amount ELSE 0 END), 0) as completed_total, '.
                'SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as completed_count, '.
                'SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as voided_count',
                [
                    PosSaleStatus::COMPLETED->value,
                    PosSaleStatus::COMPLETED->value,
                    PosSaleStatus::VOIDED->value,
                ]
            )
            ->first();

        $shiftsCount = PosShift::query()
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('opened_at', [$from, $to])
            ->count();

        $query = $baseQuery
            ->with(['cashier:id,name', 'shift:id,shift_number'])
            ->latest();

        if (! $forExport) {
            $query->limit(self::PREVIEW_LIMIT);
        }

        $sales = $query->get();

        return [
            'title' => $this->titleFor('pos'),
            'summary' => [
                'Completed Sales' => '₱'.number_format((float) ($agg->completed_total ?? 0), 2),
                'Transactions' => (string) ((int) ($agg->completed_count ?? 0)),
                'Voided Receipts' => (string) ((int) ($agg->voided_count ?? 0)),
                'Shifts Audited' => (string) $shiftsCount,
            ],
            'columns' => ['Date', 'Receipt #', 'Shift #', 'Cashier', 'Customer', 'Status', 'Total (₱)'],
            'rows' => $sales->map(fn (PosSale $s) => $this->formatPosSaleRow($s))->values()->all(),
        ];
    }

    private function streamPosSalesCsv(string $from, string $to, ?string $syId, $output): void
    {
        CsvSanitizer::putRow($output, ['Date', 'Receipt #', 'Shift #', 'Cashier', 'Customer', 'Status', 'Total (₱)']);

        $this->posSalesQuery($from, $to, $syId)
            ->with(['cashier:id,name', 'shift:id,shift_number'])
            ->latest()
            ->chunk(self::EXPORT_CHUNK_SIZE, function ($chunk) use ($output) {
                foreach ($chunk as $sale) {
                    CsvSanitizer::putRow($output, $this->formatPosSaleRow($sale));
                }
            });
    }

    /**
     * @return array<int, string>
     */
    private function formatPosSaleRow(PosSale $s): array
    {
        return [
            PhDate::dateTime($s->created_at) ?? '',
            $s->receipt_number,
            $s->shift?->shift_number ?? '-',
            $s->cashier?->name ?? '-',
            $s->customer_name ?? 'Walk-in',
            strtoupper($s->status->value),
            number_format((float) $s->total_amount, 2),
        ];
    }

    private function inventoryReport(bool $forExport = false): array
    {
        $baseQuery = Product::query()->where('is_active', true);

        $agg = (clone $baseQuery)
            ->selectRaw(
                'COUNT(*) as active_count, '.
                'COALESCE(SUM(stock_quantity), 0) as total_units, '.
                'COALESCE(SUM(stock_quantity * cost_price), 0) as total_val, '.
                'SUM(CASE WHEN stock_quantity <= min_stock_level THEN 1 ELSE 0 END) as low_count'
            )
            ->first();

        $query = $baseQuery
            ->with('category:id,name')
            ->orderBy('name');

        if (! $forExport) {
            $query->limit(self::PREVIEW_LIMIT);
        }

        $products = $query->get();

        return [
            'title' => $this->titleFor('inventory'),
            'summary' => [
                'Active SKUs' => (string) ((int) ($agg->active_count ?? 0)),
                'Total Units On-Hand' => (string) ((int) ($agg->total_units ?? 0)),
                'Total Cost Valuation' => '₱'.number_format((float) ($agg->total_val ?? 0), 2),
                'Low / Out of Stock' => (string) ((int) ($agg->low_count ?? 0)),
            ],
            'columns' => ['SKU', 'Product', 'Category', 'Type', 'On-Hand', 'Min Level', 'Unit Cost (₱)', 'Valuation (₱)'],
            'rows' => $products->map(fn (Product $p) => $this->formatInventoryRow($p))->values()->all(),
        ];
    }

    private function streamInventoryCsv($output): void
    {
        CsvSanitizer::putRow($output, ['SKU', 'Product', 'Category', 'Type', 'On-Hand', 'Min Level', 'Unit Cost (₱)', 'Valuation (₱)']);

        Product::query()
            ->with('category:id,name')
            ->where('is_active', true)
            ->orderBy('name')
            ->chunk(self::EXPORT_CHUNK_SIZE, function ($chunk) use ($output) {
                foreach ($chunk as $product) {
                    CsvSanitizer::putRow($output, $this->formatInventoryRow($product));
                }
            });
    }

    /**
     * @return array<int, string>
     */
    private function formatInventoryRow(Product $p): array
    {
        return [
            $p->sku,
            $p->name,
            $p->category?->name ?? '-',
            str_replace('_', ' ', ucwords($p->product_type->value, '_')),
            (string) $p->stock_quantity,
            (string) $p->min_stock_level,
            number_format((float) $p->cost_price, 2),
            number_format((int) $p->stock_quantity * (float) $p->cost_price, 2),
        ];
    }

    private function ledgerQuery(string $from, string $to, ?string $syId): Builder
    {
        return StockMovement::query()
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('created_at', [$from, $to]);
    }

    private function ledgerReport(string $from, string $to, ?string $syId, bool $forExport = false): array
    {
        $baseQuery = $this->ledgerQuery($from, $to, $syId);

        $agg = (clone $baseQuery)
            ->selectRaw(
                'COUNT(*) as total_matching, '.
                'COALESCE(SUM(CASE WHEN quantity_change > 0 THEN quantity_change ELSE 0 END), 0) as total_in, '.
                'COALESCE(SUM(CASE WHEN quantity_change < 0 THEN quantity_change ELSE 0 END), 0) as total_out'
            )
            ->first();

        $totalMatching = (int) ($agg->total_matching ?? 0);
        $totalIn = (int) ($agg->total_in ?? 0);
        $totalOut = (int) ($agg->total_out ?? 0);

        $query = $baseQuery
            ->with(['product:id,name,sku', 'performer:id,name'])
            ->latest();

        if (! $forExport) {
            $query->limit(self::PREVIEW_LIMIT);
        }

        $movements = $query->get();

        return [
            'title' => $this->titleFor('ledger'),
            'summary' => [
                'Movements Shown' => $totalMatching > $movements->count()
                    ? "{$movements->count()} of {$totalMatching}"
                    : (string) $movements->count(),
                'Total In (+)' => '+'.$totalIn,
                'Total Out (-)' => (string) $totalOut,
            ],
            'columns' => ['Date', 'Ref #', 'SKU', 'Product', 'Type', 'Change', 'Before', 'After', 'Actor'],
            'rows' => $movements->map(fn (StockMovement $m) => $this->formatLedgerRow($m))->values()->all(),
        ];
    }

    private function streamLedgerCsv(string $from, string $to, ?string $syId, $output): void
    {
        CsvSanitizer::putRow($output, ['Date', 'Ref #', 'SKU', 'Product', 'Type', 'Change', 'Before', 'After', 'Actor']);

        $this->ledgerQuery($from, $to, $syId)
            ->with(['product:id,name,sku', 'performer:id,name'])
            ->latest()
            ->chunk(self::EXPORT_CHUNK_SIZE, function ($chunk) use ($output) {
                foreach ($chunk as $movement) {
                    CsvSanitizer::putRow($output, $this->formatLedgerRow($movement));
                }
            });
    }

    /**
     * @return array<int, string>
     */
    private function formatLedgerRow(StockMovement $m): array
    {
        return [
            PhDate::dateTime($m->created_at) ?? '',
            $m->reference_number ?? '-',
            $m->product?->sku ?? '-',
            $m->product?->name ?? '-',
            strtoupper($m->movement_type->value),
            $m->quantity_change > 0 ? "+{$m->quantity_change}" : (string) $m->quantity_change,
            (string) $m->balance_before,
            (string) $m->balance_after,
            $m->performer?->name ?? 'System',
        ];
    }

    private function requisitionsQuery(string $from, string $to, ?string $syId): Builder
    {
        return Requisition::query()
            ->when($syId, fn ($q) => $q->where('school_year_id', $syId))
            ->whereBetween('created_at', [$from, $to]);
    }

    private function requisitionsReport(string $from, string $to, ?string $syId, bool $forExport = false): array
    {
        $baseQuery = $this->requisitionsQuery($from, $to, $syId);

        $agg = (clone $baseQuery)
            ->selectRaw(
                'COUNT(*) as total_count, '.
                'SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as released_count, '.
                'SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) as pending_count',
                [RequisitionStatus::RELEASED->value, RequisitionStatus::PENDING->value]
            )
            ->first();

        $totalQtyReleased = (int) DB::table('requisitions')
            ->join('requisition_items', 'requisitions.id', '=', 'requisition_items.requisition_id')
            ->whereNull('requisitions.deleted_at')
            ->whereNull('requisition_items.deleted_at')
            ->when($syId, fn ($q) => $q->where('requisitions.school_year_id', $syId))
            ->whereBetween('requisitions.created_at', [$from, $to])
            ->sum('requisition_items.released_qty');

        $query = $baseQuery
            ->with('department:id,name,code')
            ->withSum('items as req_qty_sum', 'requested_qty')
            ->withSum('items as appr_qty_sum', 'approved_qty')
            ->withSum('items as rel_qty_sum', 'released_qty')
            ->latest();

        if (! $forExport) {
            $query->limit(self::PREVIEW_LIMIT);
        }

        $reqs = $query->get();

        return [
            'title' => $this->titleFor('requisitions'),
            'summary' => [
                'Total Requests' => (string) ((int) ($agg->total_count ?? 0)),
                'Released' => (string) ((int) ($agg->released_count ?? 0)),
                'Pending' => (string) ((int) ($agg->pending_count ?? 0)),
                'Total Qty Released' => (string) $totalQtyReleased,
            ],
            'columns' => ['Date', 'Ref #', 'Department', 'Requester', 'Status', 'Req Qty', 'Appr Qty', 'Rel Qty', 'Received By'],
            'rows' => $reqs->map(fn (Requisition $r) => $this->formatRequisitionRow($r))->values()->all(),
        ];
    }

    private function streamRequisitionsCsv(string $from, string $to, ?string $syId, $output): void
    {
        CsvSanitizer::putRow($output, ['Date', 'Ref #', 'Department', 'Requester', 'Status', 'Req Qty', 'Appr Qty', 'Rel Qty', 'Received By']);

        $this->requisitionsQuery($from, $to, $syId)
            ->with('department:id,name,code')
            ->withSum('items as req_qty_sum', 'requested_qty')
            ->withSum('items as appr_qty_sum', 'approved_qty')
            ->withSum('items as rel_qty_sum', 'released_qty')
            ->latest()
            ->chunk(self::EXPORT_CHUNK_SIZE, function ($chunk) use ($output) {
                foreach ($chunk as $req) {
                    CsvSanitizer::putRow($output, $this->formatRequisitionRow($req));
                }
            });
    }

    /**
     * @return array<int, string>
     */
    private function formatRequisitionRow(Requisition $r): array
    {
        return [
            PhDate::dateTime($r->created_at) ?? '',
            $r->reference_number,
            "{$r->department?->code} - {$r->department?->name}",
            $r->requester_name,
            strtoupper(str_replace('_', ' ', $r->status->value)),
            (string) ((int) ($r->req_qty_sum ?? 0)),
            (string) ((int) ($r->appr_qty_sum ?? 0)),
            (string) ((int) ($r->rel_qty_sum ?? 0)),
            $r->received_by_name ?? '-',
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
            'title' => $this->titleFor('free_supplies'),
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

    private function streamFreeSuppliesCsv(?string $syId, $output): void
    {
        $report = $this->freeSuppliesReport($syId);
        CsvSanitizer::putRow($output, $report['columns']);
        foreach ($report['rows'] as $row) {
            CsvSanitizer::putRow($output, $row);
        }
    }
}
