<?php

namespace App\Actions\Pos;

use App\Enums\PosShiftStatus;
use App\Models\PosShift;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VerifyPosShiftAction
{
    public function execute(string $shiftId, ?string $notes, User $head): PosShift
    {
        return DB::transaction(function () use ($shiftId, $notes, $head) {
            /** @var PosShift $shift */
            $shift = PosShift::query()->whereKey($shiftId)->lockForUpdate()->firstOrFail();

            if ($shift->status !== PosShiftStatus::CLOSED) {
                throw ValidationException::withMessages([
                    'shift' => 'Only closed shifts can be verified for cash remittance.',
                ]);
            }

            $shift->update([
                'status' => PosShiftStatus::VERIFIED,
                'verified_by' => $head->id,
                'verified_at' => now(),
                'notes' => $notes ? trim(($shift->notes ? $shift->notes.' | ' : '')."Head: {$notes}") : $shift->notes,
            ]);

            AuditLogger::log(
                'pos',
                'verified_remittance',
                "Verified cash remittance for shift {$shift->shift_number} (Variance: ₱".number_format((float) $shift->variance, 2).').',
                $shift,
                ['variance' => $shift->variance],
                $head
            );

            return $shift->fresh();
        });
    }
}
