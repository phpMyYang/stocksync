<?php

namespace App\Actions\Pos;

use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Enums\PosShiftStatus;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Realtime\RealtimeBroadcaster;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ClosePosShiftAction
{
    public function execute(float $declaredCash, ?string $notes, User $cashier): PosShift
    {
        $closed = DB::transaction(function () use ($declaredCash, $notes, $cashier) {
            /** @var PosShift|null $shift */
            $shift = PosShift::query()
                ->where('user_id', $cashier->id)
                ->where('status', PosShiftStatus::OPEN)
                ->lockForUpdate()
                ->first();

            if (! $shift) {
                throw ValidationException::withMessages([
                    'shift' => 'No open shift found to close.',
                ]);
            }

            $pendingVoidsCount = PosVoidRequest::query()
                ->where('status', AdjustmentStatus::PENDING)
                ->whereHas('sale', fn ($q) => $q->where('pos_shift_id', $shift->id))
                ->count();

            if ($pendingVoidsCount > 0) {
                throw ValidationException::withMessages([
                    'shift' => "Cannot close shift {$shift->shift_number} while {$pendingVoidsCount} pending void request(s) await Head review.",
                ]);
            }

            $completedSales = (float) PosSale::query()
                ->where('pos_shift_id', $shift->id)
                ->where('status', PosSaleStatus::COMPLETED)
                ->sum('total_amount');

            $expected = round((float) $shift->opening_cash + $completedSales, 2);
            $declared = round($declaredCash, 2);
            $variance = round($declared - $expected, 2);

            $shift->update([
                'closed_at' => now(),
                'expected_cash' => $expected,
                'declared_cash' => $declared,
                'variance' => $variance,
                'status' => PosShiftStatus::CLOSED,
                'notes' => $notes ?: $shift->notes,
            ]);

            AuditLogger::log(
                'pos',
                'closed_shift',
                "Closed POS shift {$shift->shift_number}. Expected: ₱".number_format($expected, 2).', Declared: ₱'.number_format($declared, 2).'.',
                $shift,
                ['expected_cash' => $expected, 'declared_cash' => $declared, 'variance' => $variance],
                $cashier
            );

            return $shift->fresh();
        });

        RealtimeBroadcaster::notifyHead(
            type: 'pos.shift_closed',
            title: 'POS Shift Ready for Remittance',
            message: "{$cashier->name} closed shift {$closed->shift_number} (Variance: ₱".number_format((float) $closed->variance, 2).').',
            severity: (float) $closed->variance < 0 ? 'warning' : 'info',
            meta: ['shift_number' => $closed->shift_number]
        );

        return $closed;
    }
}
