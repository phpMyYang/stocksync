<?php

namespace App\Actions\Requisition;

use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Models\Department;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\RequisitionItem;
use App\Models\SchoolYear;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateRequisitionAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function execute(Department $department, array $data, ?User $encoder = null): Requisition
    {
        $requisition = DB::transaction(function () use ($department, $data, $encoder) {
            $schoolYear = SchoolYear::query()->where('is_active', true)->first();
            if (! $schoolYear) {
                throw ValidationException::withMessages([
                    'department_id' => 'No active School Year is configured. Please contact the system administrator.',
                ]);
            }

            $qtyByProduct = [];
            foreach ($data['items'] as $row) {
                $pid = $row['product_id'];
                $qtyByProduct[$pid] = ($qtyByProduct[$pid] ?? 0) + (int) $row['quantity'];
            }

            $products = Product::query()
                ->whereIn('id', array_keys($qtyByProduct))
                ->where('is_active', true)
                ->where('product_type', ProductType::OFFICE_SUPPLY)
                ->get()
                ->keyBy('id');

            if ($products->count() !== count($qtyByProduct)) {
                throw ValidationException::withMessages([
                    'items' => 'One or more selected items are not valid active Office Supplies.',
                ]);
            }

            $requisition = Requisition::create([
                'reference_number' => $this->ledger->generateReference('REQ'),
                'department_id' => $department->id,
                'school_year_id' => $schoolYear->id,
                'requester_name' => trim($data['requester_name']),
                'purpose' => $data['purpose'] ?? null,
                'status' => RequisitionStatus::PENDING,
                'encoded_by' => $encoder?->id,
            ]);

            foreach ($qtyByProduct as $productId => $qty) {
                RequisitionItem::create([
                    'requisition_id' => $requisition->id,
                    'product_id' => $productId,
                    'requested_qty' => $qty,
                    'approved_qty' => null,
                    'released_qty' => 0,
                ]);
            }

            AuditLogger::log(
                'requisitions',
                $encoder ? 'walkin_encoded' : 'portal_submitted',
                "Submitted requisition {$requisition->reference_number} for {$department->name} ({$requisition->requester_name}).",
                $requisition,
                ['items_count' => count($qtyByProduct), 'source' => $encoder ? 'staff_walkin' : 'department_portal'],
                $encoder
            );

            return $requisition->load(['department:id,name,code', 'items.product:id,name,sku,unit_of_measure']);
        });

        RealtimeBroadcaster::notifyHead(
            type: 'requisition.submitted',
            title: 'New Department Requisition',
            message: "{$department->name} submitted {$requisition->reference_number} ({$requisition->requester_name}).",
            severity: 'info',
            meta: ['reference_number' => $requisition->reference_number]
        );

        return $requisition;
    }
}
