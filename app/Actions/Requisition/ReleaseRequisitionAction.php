<?php

namespace App\Actions\Requisition;

use App\Enums\RequisitionStatus;
use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use App\Services\Realtime\RealtimeBroadcaster;
use App\Services\Requisition\DepartmentPinService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ReleaseRequisitionAction
{
    public function __construct(
        private readonly StockLedgerService $ledger,
        private readonly DepartmentPinService $pinService
    ) {}

    public function execute(string $requisitionId, array $data, User $staff): Requisition
    {
        $releasable = [
            RequisitionStatus::APPROVED,
            RequisitionStatus::PARTIALLY_APPROVED,
            RequisitionStatus::READY_FOR_PICKUP,
        ];

        $method = $data['verification_method'];

        // Verify Department PIN outside DB::transaction so failed attempt counts & security audit logs persist
        if ($method === 'pin') {
            $preCheck = Requisition::query()
                ->with('department')
                ->whereKey($requisitionId)
                ->firstOrFail();

            if (! in_array($preCheck->status, $releasable, true)) {
                throw ValidationException::withMessages([
                    'status' => "Requisition {$preCheck->reference_number} is not eligible for release.",
                ]);
            }

            $this->pinService->verifyOrFail($preCheck->department, (string) $data['access_pin'], 'access_pin');
        }

        $released = DB::transaction(function () use ($requisitionId, $data, $staff, $releasable, $method) {
            /** @var Requisition $requisition */
            $requisition = Requisition::query()
                ->with(['department', 'items'])
                ->whereKey($requisitionId)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($requisition->status, $releasable, true)) {
                throw ValidationException::withMessages([
                    'status' => "Requisition {$requisition->reference_number} is not eligible for release.",
                ]);
            }

            $signaturePath = null;
            if ($method !== 'pin') {
                $signaturePath = $this->storeSignature((string) $data['signature_data'], $requisition->reference_number);
            }

            $releasableItems = $requisition->items
                ->filter(fn ($i) => (int) ($i->approved_qty ?? 0) > 0)
                ->sortBy('product_id');

            if ($releasableItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'items' => 'No approved items available to release.',
                ]);
            }

            $productIds = $releasableItems->pluck('product_id')->unique()->values()->all();
            $lockedProducts = Product::query()
                ->whereIn('id', $productIds)
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($releasableItems as $item) {
                $qty = (int) $item->approved_qty;
                /** @var Product|null $product */
                $product = $lockedProducts->get($item->product_id);

                if (! $product || $product->stock_quantity < $qty) {
                    $avail = $product?->stock_quantity ?? 0;
                    $name = $product?->name ?? 'Item';

                    throw ValidationException::withMessages([
                        'items' => "Insufficient stock to release {$name}. Approved: {$qty}, On-hand: {$avail}.",
                    ]);
                }
            }

            foreach ($releasableItems as $item) {
                $qty = (int) $item->approved_qty;
                $item->update(['released_qty' => $qty]);

                $this->ledger->record(
                    productId: $item->product_id,
                    type: StockMovementType::DEPARTMENT_RELEASE,
                    quantityChange: -$qty,
                    actor: $staff,
                    referenceNumber: $requisition->reference_number,
                    reference: $requisition,
                    remarks: "Released to {$requisition->department->name} (Received by: {$data['received_by_name']})"
                );
            }

            $requisition->update([
                'status' => RequisitionStatus::RELEASED,
                'released_by' => $staff->id,
                'released_at' => now(),
                'received_by_name' => trim($data['received_by_name']),
                'signature_path' => $signaturePath,
                'pickup_verified_via' => $method,
            ]);

            AuditLogger::log(
                'requisitions',
                'released',
                "Released requisition {$requisition->reference_number} to {$requisition->department->name} (Received by {$requisition->received_by_name}, verified via {$method}).",
                $requisition,
                ['verified_via' => $method],
                $staff
            );

            return $requisition->fresh(['department:id,name,code', 'items.product:id,name,sku,unit_of_measure', 'releaser:id,name', 'reviewer:id,name']);
        });

        RealtimeBroadcaster::notifyHead(
            type: 'requisition.released',
            title: 'Requisition Released',
            message: "{$staff->name} released {$released->reference_number} to {$released->department?->name} (Received by {$released->received_by_name}).",
            severity: 'success',
            meta: ['reference_number' => $released->reference_number]
        );

        return $released;
    }

    private function storeSignature(string $dataUri, string $refNumber): string
    {
        if (! preg_match('/^data:image\/png;base64,/', $dataUri)) {
            throw ValidationException::withMessages([
                'signature_data' => 'Please provide a valid drawn signature.',
            ]);
        }

        $decoded = base64_decode(substr($dataUri, strpos($dataUri, ',') + 1), true);
        if ($decoded === false || strlen($decoded) < 100) {
            throw ValidationException::withMessages([
                'signature_data' => 'Signature image appears empty or invalid.',
            ]);
        }

        if (strlen($decoded) > 2 * 1024 * 1024) {
            throw ValidationException::withMessages([
                'signature_data' => 'Signature image exceeds the maximum allowed size of 2 MB.',
            ]);
        }

        $filename = 'signatures/'.strtolower($refNumber).'_'.time().'.png';
        Storage::disk('public')->put($filename, $decoded);

        return $filename;
    }
}
