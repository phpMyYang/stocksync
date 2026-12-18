<?php

namespace App\Actions\Pos;

use App\Enums\PosShiftStatus;
use App\Models\PosShift;
use App\Models\SchoolYear;
use App\Models\User;
use App\Services\AuditLogger;
use App\Services\Inventory\StockLedgerService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OpenPosShiftAction
{
    public function __construct(private readonly StockLedgerService $ledger) {}

    public function execute(float $openingCash, User $cashier, ?string $notes = null): PosShift
    {
        return DB::transaction(function () use ($openingCash, $cashier, $notes) {
            $existing = PosShift::query()
                ->where('user_id', $cashier->id)
                ->where('status', PosShiftStatus::OPEN)
                ->lockForUpdate()
                ->first();

            if ($existing) {
                throw ValidationException::withMessages([
                    'shift' => "You already have an open shift ({$existing->shift_number}).",
                ]);
            }

            $schoolYear = SchoolYear::query()->where('is_active', true)->first();
            if (! $schoolYear) {
                throw ValidationException::withMessages([
                    'school_year' => 'No active School Year configured. Contact your Admin.',
                ]);
            }

            $shift = PosShift::create([
                'shift_number' => $this->ledger->generateReference('SHF'),
                'user_id' => $cashier->id,
                'school_year_id' => $schoolYear->id,
                'opened_at' => now(),
                'opening_cash' => $openingCash,
                'expected_cash' => $openingCash,
                'status' => PosShiftStatus::OPEN,
                'notes' => $notes,
            ]);

            AuditLogger::log(
                'pos',
                'opened_shift',
                "Opened POS shift {$shift->shift_number} with opening cash ₱".number_format($openingCash, 2).'.',
                $shift,
                ['opening_cash' => $openingCash],
                $cashier
            );

            return $shift;
        });
    }
}
