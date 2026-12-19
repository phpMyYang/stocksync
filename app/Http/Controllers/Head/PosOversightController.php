<?php

namespace App\Http\Controllers\Head;

use App\Actions\Pos\ReviewPosVoidRequestAction;
use App\Actions\Pos\VerifyPosShiftAction;
use App\Enums\AdjustmentStatus;
use App\Enums\PosSaleStatus;
use App\Http\Controllers\Controller;
use App\Models\PosSale;
use App\Models\PosShift;
use App\Models\PosVoidRequest;
use App\Services\AuditLogger;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PosOversightController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $request->string('tab', 'shifts')->toString();

        $shifts = PosShift::query()
            ->with(['user:id,name', 'verifier:id,name'])
            ->withCount('sales')
            ->latest('opened_at')
            ->paginate(PerPage::resolve($request, 10, 'shifts_per_page'), ['*'], 'shifts_page')
            ->withQueryString();

        $voidRequests = PosVoidRequest::query()
            ->with(['sale:id,receipt_number,total_amount,status', 'requester:id,name', 'approver:id,name'])
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'voids_per_page'), ['*'], 'voids_page')
            ->withQueryString();

        $recentSales = PosSale::query()
            ->with(['cashier:id,name', 'shift:id,shift_number', 'items.product:id,name,sku'])
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'sales_per_page'), ['*'], 'sales_page')
            ->withQueryString();

        return Inertia::render('head/pos/index', [
            'activeTab' => in_array($tab, ['shifts', 'voids', 'sales'], true) ? $tab : 'shifts',
            'shifts' => $shifts,
            'voidRequests' => $voidRequests,
            'recentSales' => $recentSales,
            'hasOverridePin' => ! empty($request->user()->override_pin),
            'stats' => [
                'today_revenue' => round((float) PosSale::where('status', PosSaleStatus::COMPLETED)->whereDate('created_at', today())->sum('total_amount'), 2),
                'pending_voids' => PosVoidRequest::where('status', AdjustmentStatus::PENDING)->count(),
                'unverified_shifts' => PosShift::where('status', 'closed')->count(),
            ],
        ]);
    }

    public function verifyShift(Request $request, PosShift $shift, VerifyPosShiftAction $action): RedirectResponse
    {
        $validated = $request->validate([
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        $action->execute($shift->id, $validated['notes'] ?? null, $request->user());

        return back()->with('success', "Cash remittance for shift {$shift->shift_number} verified.");
    }

    public function reviewVoid(Request $request, PosVoidRequest $voidRequest, ReviewPosVoidRequestAction $action): RedirectResponse
    {
        $validated = $request->validate([
            'decision' => ['required', Rule::in(['approve', 'reject'])],
        ]);

        $result = $action->execute($voidRequest->id, $validated['decision'], $request->user());

        return back()->with(
            $validated['decision'] === 'approve' ? 'warning' : 'info',
            "Void request has been {$result->status->value}."
        );
    }

    public function updateOverridePin(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'override_pin' => ['required', 'digits:6', 'confirmed'],
        ]);

        $request->user()->update([
            'override_pin' => Hash::make($validated['override_pin']),
        ]);

        AuditLogger::log('pos', 'updated_override_pin', 'Updated Head Override PIN for POS void authorization.');

        return back()->with('success', 'Your 6-digit Head Override PIN has been updated.');
    }
}
