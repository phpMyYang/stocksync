<?php

namespace App\Actions\Pos;

use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Enums\StockMovementType;
use App\Enums\UserRole;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class VoidPosSaleAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function executeWithOverridePin(
        string $saleId,
        string $headId,
        string $overridePin,
        string $reason,
        User $requester
    ): PosSale {
        $throttleKey = 'pos-override-pin:'.$requester->id.'|'.request()->ip();

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            throw ValidationException::withMessages([
                'override_pin' => "Too many failed Head Override PIN attempts. Try again in {$seconds} seconds.",
            ]);
        }

        /** @var User|null $head */
        $head = User::query()
            ->whereKey($headId)
            ->where('role', UserRole::HEAD)
            ->where('is_active', true)
            ->first();

        if (! $head || ! $head->override_pin || ! Hash::check($overridePin, $head->override_pin)) {
            RateLimiter::hit($throttleKey, 300);

            throw ValidationException::withMessages([
                'override_pin' => 'Invalid Head Override PIN.',
            ]);
        }

        RateLimiter::clear($throttleKey);

        $voided = $this->performVoid($saleId, $reason, $requester, $head);

        RealtimeBroadcaster::notifyHead(
            type: 'pos.void_override',
            title: 'POS Voided via Override PIN',
            message: "{$requester->name} voided {$voided->receipt_number} using {$head->name}'s Override PIN (₱".number_format((float) $voided->total_amount, 2).').',
            severity: 'warning',
            meta: ['receipt_number' => $voided->receipt_number]
        );

        return $voided;
    }

    public function performVoid(
        string $saleId,
        string $reason,
        User $requester,
        User $approver,
        ?PosVoidRequest $existingRequest = null
    ): PosSale {
        return DB::transaction(function () use ($saleId, $reason, $requester, $approver, $existingRequest) {
            /** @var PosSale $sale */
            $sale = PosSale::query()
                ->with('items')
                ->whereKey($saleId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($sale->status !== PosSaleStatus::COMPLETED) {
                throw ValidationException::withMessages([
                    'sale' => "Receipt {$sale->receipt_number} is already voided.",
                ]);
            }

            $sale->update([
                'status' => PosSaleStatus::VOIDED,
                'voided_at' => now(),
                'voided_by' => $approver->id,
            ]);

            if ($existingRequest) {
                $existingRequest->update([
                    'status' => AdjustmentStatus::APPROVED,
                    'approved_by' => $approver->id,
                    'approved_at' => now(),
                ]);
            } else {
                PosVoidRequest::create([
                    'pos_sale_id' => $sale->id,
                    'requested_by' => $requester->id,
                    'approved_by' => $approver->id,
                    'reason' => $reason,
                    'status' => AdjustmentStatus::APPROVED,
                    'approved_at' => now(),
                ]);
            }

            foreach ($sale->items as $item) {
                $this->ledger->record(
                    productId: $item->product_id,
                    type: StockMovementType::POS_VOID_RETURN,
                    quantityChange: (int) $item->quantity,
                    actor: $approver,
                    referenceNumber: $sale->receipt_number,
                    reference: $sale,
                    remarks: "POS void stock return: {$reason}"
                );
            }

            // Recalculate shift expected cash (and variance if already closed)
            $shift = PosShift::query()->whereKey($sale->pos_shift_id)->lockForUpdate()->first();
            if ($shift) {
                $completedSum = (float) PosSale::query()
                    ->where('pos_shift_id', $shift->id)
                    ->where('status', PosSaleStatus::COMPLETED)
                    ->sum('total_amount');

                $expected = round((float) $shift->opening_cash + $completedSum, 2);
                $updates = ['expected_cash' => $expected];
                if ($shift->declared_cash !== null) {
                    $updates['variance'] = round((float) $shift->declared_cash - $expected, 2);
                }
                $shift->update($updates);
            }

            AuditLogger::log(
                'pos',
                'sale_voided',
                "Voided POS receipt {$sale->receipt_number} (₱".number_format((float) $sale->total_amount, 2)."). Reason: {$reason}",
                $sale,
                ['approved_by' => $approver->name, 'requested_by' => $requester->name],
                $approver
            );

            return $sale->fresh();
        });
    }
}
