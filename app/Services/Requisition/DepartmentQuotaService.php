<?php

namespace App\Services\Requisition;

use App\Enums\RequisitionStatus;
use Illuminate\Support\Facades\DB;

class DepartmentQuotaService
{
    /**
     * Compute current-month committed/released cost per department ID.
     *
     * @param  array<int, string>  $departmentIds
     * @return array<string, float>
     */
    public function monthlySpendMap(array $departmentIds): array
    {
        $ids = array_values(array_unique(array_filter($departmentIds)));
        if (empty($ids)) {
            return [];
        }

        $start = now()->startOfMonth();
        $end = now()->endOfMonth();

        $activeStatuses = [
            RequisitionStatus::APPROVED->value,
            RequisitionStatus::PARTIALLY_APPROVED->value,
            RequisitionStatus::READY_FOR_PICKUP->value,
            RequisitionStatus::RELEASED->value,
        ];

        $rows = DB::table('requisitions')
            ->join('requisition_items', 'requisition_items.requisition_id', '=', 'requisitions.id')
            ->join('products', 'products.id', '=', 'requisition_items.product_id')
            ->whereNull('requisitions.deleted_at')
            ->whereIn('requisitions.department_id', $ids)
            ->whereIn('requisitions.status', $activeStatuses)
            ->whereBetween('requisitions.created_at', [$start, $end])
            ->groupBy('requisitions.department_id')
            ->selectRaw(
                'requisitions.department_id, COALESCE(SUM((CASE WHEN requisition_items.released_qty > 0 THEN requisition_items.released_qty ELSE COALESCE(requisition_items.approved_qty, 0) END) * products.cost_price), 0) as total_cost'
            )
            ->get();

        $map = [];
        foreach ($ids as $id) {
            $map[$id] = 0.0;
        }
        foreach ($rows as $row) {
            $map[$row->department_id] = round((float) $row->total_cost, 2);
        }

        return $map;
    }

    /**
     * @return array{monthly_quota: ?float, monthly_used: float, monthly_remaining: ?float, utilization_percent: ?float, exceeded: bool}
     */
    public function formatSummary(?float $quota, float $used): array
    {
        if ($quota === null || $quota <= 0) {
            return [
                'monthly_quota' => $quota,
                'monthly_used' => round($used, 2),
                'monthly_remaining' => null,
                'utilization_percent' => null,
                'exceeded' => false,
            ];
        }

        $remaining = round($quota - $used, 2);

        return [
            'monthly_quota' => round($quota, 2),
            'monthly_used' => round($used, 2),
            'monthly_remaining' => $remaining,
            'utilization_percent' => round(($used / $quota) * 100, 1),
            'exceeded' => $used > $quota,
        ];
    }
}
