<?php

namespace App\Actions\FreeSupplies;

use App\Enums\ClaimStatus;
use App\Enums\StockMovementType;
use App\Models\FreeSupplyCampaign;
use App\Models\Product;
use App\Models\Student;
use App\Models\StudentClaim;
use App\Models\StudentClaimItem;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\FreeSupplies\FreeSupplyProgressService;
use App\Services\Inventory\StockLedgerService;
use App\Support\PhDate;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ReleaseStudentKitAction
{
    public function __construct(
        private readonly StockLedgerService $ledger,
        private readonly FreeSupplyProgressService $progress
    ) {}

    public function execute(
        string $campaignId,
        string $studentId,
        array $releaseItems,
        ?string $remarks,
        User $staff,
        ?string $receivedByName = null,
        ?string $signatureData = null
    ): StudentClaim {
        return DB::transaction(function () use ($campaignId, $studentId, $releaseItems, $remarks, $staff, $receivedByName, $signatureData) {
            /** @var Student $student */
            $student = Student::query()->whereKey($studentId)->lockForUpdate()->firstOrFail();

            /** @var FreeSupplyCampaign $campaign */
            $campaign = FreeSupplyCampaign::query()
                ->with(['items.product:id,name,sku,unit_of_measure'])
                ->whereKey($campaignId)
                ->firstOrFail();

            if (! $campaign->is_active) {
                throw ValidationException::withMessages([
                    'campaign_id' => 'This free supplies campaign is currently inactive.',
                ]);
            }

            $scheduleStatus = $campaign->scheduleStatus();
            if ($scheduleStatus === 'upcoming') {
                throw ValidationException::withMessages([
                    'campaign_id' => 'This campaign is not open yet. Distribution starts on '.PhDate::date($campaign->starts_at).'.',
                ]);
            }
            if ($scheduleStatus === 'ended') {
                throw ValidationException::withMessages([
                    'campaign_id' => 'This campaign distribution window ended on '.PhDate::date($campaign->ends_at).'.',
                ]);
            }

            if (! $this->progress->isStudentEligible($campaign, $student)) {
                throw ValidationException::withMessages([
                    'student_id' => 'This student is not eligible for the selected campaign (grade/section or school year mismatch).',
                ]);
            }

            if ($campaign->items->isEmpty()) {
                throw ValidationException::withMessages([
                    'campaign_id' => 'This campaign has no kit items configured.',
                ]);
            }

            /** @var StudentClaim|null $claim */
            $claim = StudentClaim::query()
                ->with('items')
                ->where('campaign_id', $campaign->id)
                ->where('student_id', $student->id)
                ->lockForUpdate()
                ->first();

            if ($claim && $claim->status === ClaimStatus::CLAIMED) {
                throw ValidationException::withMessages([
                    'student_id' => "DOUBLE-CLAIM BLOCKED: {$student->full_name} ({$student->student_number}) has already fully claimed {$campaign->name} [{$claim->reference_number}].",
                ]);
            }

            // Build deterministic map of requested release quantities
            $requestedQtyMap = [];
            foreach ($releaseItems as $row) {
                $qty = (int) ($row['quantity'] ?? 0);
                if ($qty > 0) {
                    $pid = $row['product_id'];
                    $requestedQtyMap[$pid] = ($requestedQtyMap[$pid] ?? 0) + $qty;
                }
            }

            if (empty($requestedQtyMap)) {
                throw ValidationException::withMessages([
                    'items' => 'Select at least one item with a release quantity greater than 0.',
                ]);
            }

            // Validate signature payload before touching disk or mutating stock
            $decodedSignature = null;
            if ($signatureData !== null && trim($signatureData) !== '') {
                $decodedSignature = $this->decodeAndValidateSignature($signatureData);
            }

            $receiverName = trim((string) ($receivedByName ?: $student->full_name));

            if (! $claim) {
                $claim = StudentClaim::create([
                    'reference_number' => $this->ledger->generateReference('CLM'),
                    'campaign_id' => $campaign->id,
                    'student_id' => $student->id,
                    'school_year_id' => $campaign->school_year_id,
                    'status' => ClaimStatus::PARTIAL,
                    'released_by' => $staff->id,
                    'claimed_at' => now(),
                    'received_by_name' => $receiverName,
                    'remarks' => $remarks,
                ]);

                foreach ($campaign->items as $cItem) {
                    StudentClaimItem::create([
                        'student_claim_id' => $claim->id,
                        'product_id' => $cItem->product_id,
                        'required_qty' => $cItem->quantity_per_student,
                        'claimed_qty' => 0,
                    ]);
                }

                $claim->load('items');
            }

            ksort($requestedQtyMap);
            $claimItemsByProduct = $claim->items->keyBy('product_id');

            $lockedProducts = Product::query()
                ->whereIn('id', array_keys($requestedQtyMap))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($requestedQtyMap as $productId => $qtyToRelease) {
                /** @var StudentClaimItem|null $claimItem */
                $claimItem = $claimItemsByProduct->get($productId);
                if (! $claimItem) {
                    throw ValidationException::withMessages([
                        'items' => 'One of the selected items is not part of this campaign kit.',
                    ]);
                }

                $remainingAllowed = (int) $claimItem->required_qty - (int) $claimItem->claimed_qty;
                if ($remainingAllowed <= 0) {
                    $pName = $lockedProducts->get($productId)?->name ?? 'Item';
                    throw ValidationException::withMessages([
                        'items' => "DOUBLE-CLAIM BLOCKED: {$pName} has already been fully claimed by this student.",
                    ]);
                }

                if ($qtyToRelease > $remainingAllowed) {
                    $pName = $lockedProducts->get($productId)?->name ?? 'Item';
                    throw ValidationException::withMessages([
                        'items' => "Cannot release {$qtyToRelease} of {$pName}. Remaining entitlement is only {$remainingAllowed}.",
                    ]);
                }

                /** @var Product|null $product */
                $product = $lockedProducts->get($productId);
                if (! $product || $product->stock_quantity < $qtyToRelease) {
                    $avail = $product?->stock_quantity ?? 0;
                    $pName = $product?->name ?? 'Item';
                    throw ValidationException::withMessages([
                        'items' => "Insufficient stock for {$pName}. Requested: {$qtyToRelease}, Available: {$avail}. Release partial kit instead.",
                    ]);
                }
            }

            // Persist new signature only after all eligibility & stock checks succeed
            $previousSignaturePath = $claim->signature_path;
            $signaturePath = $previousSignaturePath;
            if ($decodedSignature !== null) {
                $signaturePath = $this->persistPrivateSignature($decodedSignature, $claim->reference_number);
                if ($previousSignaturePath && $previousSignaturePath !== $signaturePath) {
                    Storage::disk('local')->delete($previousSignaturePath);
                    Storage::disk('public')->delete($previousSignaturePath);
                }
            }

            foreach ($requestedQtyMap as $productId => $qtyToRelease) {
                /** @var StudentClaimItem $claimItem */
                $claimItem = $claimItemsByProduct->get($productId);
                $claimItem->update([
                    'claimed_qty' => (int) $claimItem->claimed_qty + $qtyToRelease,
                    'released_by' => $staff->id,
                    'last_released_at' => now(),
                ]);

                $this->ledger->record(
                    productId: $productId,
                    type: StockMovementType::FREE_STUDENT_CLAIM,
                    quantityChange: -$qtyToRelease,
                    actor: $staff,
                    referenceNumber: $claim->reference_number,
                    reference: $claim,
                    remarks: "Free kit release ({$campaign->name}) to {$student->student_number} - {$student->full_name} (Received by: {$receiverName})"
                );
            }

            $claim->load('items');
            $allFulfilled = $claim->items->every(fn (StudentClaimItem $i) => (int) $i->claimed_qty >= (int) $i->required_qty);

            $claim->update([
                'status' => $allFulfilled ? ClaimStatus::CLAIMED : ClaimStatus::PARTIAL,
                'released_by' => $staff->id,
                'claimed_at' => now(),
                'received_by_name' => $receiverName,
                'signature_path' => $signaturePath,
                'remarks' => $remarks ?: $claim->remarks,
            ]);

            AuditLogger::log(
                'free_supplies',
                $allFulfilled ? 'kit_claimed_full' : 'kit_claimed_partial',
                'Released '.($allFulfilled ? 'full' : 'partial')." kit ({$campaign->name}) to {$student->student_number} ({$student->full_name}) [{$claim->reference_number}].",
                $claim,
                [
                    'released_items' => $requestedQtyMap,
                    'status' => $claim->status->value,
                    'received_by_name' => $receiverName,
                    'has_signature' => (bool) $signaturePath,
                ],
                $staff
            );

            return $claim->fresh([
                'campaign:id,name',
                'student:id,student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section',
                'releaser:id,name',
                'items.product:id,name,sku,unit_of_measure',
            ]);
        });
    }

    private function decodeAndValidateSignature(string $dataUri): string
    {
        if (! preg_match('/^data:image\/png;base64,/', $dataUri)) {
            throw ValidationException::withMessages([
                'signature_data' => 'Please provide a valid drawn signature.',
            ]);
        }

        $decoded = base64_decode(substr($dataUri, strpos($dataUri, ',') + 1), true);
        if ($decoded === false || strlen($decoded) < 68) {
            throw ValidationException::withMessages([
                'signature_data' => 'Signature image appears empty or invalid.',
            ]);
        }

        if (strlen($decoded) > 2 * 1024 * 1024) {
            throw ValidationException::withMessages([
                'signature_data' => 'Signature image exceeds the maximum allowed size of 2 MB.',
            ]);
        }

        $info = @getimagesizefromstring($decoded);
        if (! str_starts_with($decoded, "\x89PNG\r\n\x1a\n") || $info === false || ($info[2] ?? null) !== IMAGETYPE_PNG) {
            throw ValidationException::withMessages([
                'signature_data' => 'Signature payload must be a valid PNG image.',
            ]);
        }

        return $decoded;
    }

    private function persistPrivateSignature(string $decodedPng, string $refNumber): string
    {
        $safeRef = preg_replace('/[^a-z0-9_-]/', '', strtolower($refNumber)) ?: 'clm';
        $filename = 'signatures/claims/'.$safeRef.'_'.Str::random(16).'.png';
        Storage::disk('local')->put($filename, $decodedPng);

        return $filename;
    }
}
