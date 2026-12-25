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
use App\Models\SystemSetting;
use App\Services\AuditLogger;
use App\Support\PerPage;
use App\Support\PhDate;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PosOversightController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $request->string('tab', 'shifts')->toString();
        $activeTab = in_array($tab, ['shifts', 'voids', 'sales'], true) ? $tab : 'shifts';
        $search = trim($request->string('search')->toString());
        $status = $request->string('status')->toString();
        $like = $search !== '' ? '%'.addcslashes($search, '%_\\').'%' : null;

        $shifts = PosShift::query()
            ->with(['user:id,name', 'verifier:id,name'])
            ->withCount('sales')
            ->when($activeTab === 'shifts' && $like !== null, function ($q) use ($like) {
                $q->where(function ($sub) use ($like) {
                    $sub->where('shift_number', 'like', $like)
                        ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', $like));
                });
            })
            ->when(
                $activeTab === 'shifts' && in_array($status, ['open', 'closed', 'verified'], true),
                fn ($q) => $q->where('status', $status)
            )
            ->latest('opened_at')
            ->paginate(PerPage::resolve($request, 10, 'shifts_per_page'), ['*'], 'shifts_page')
            ->withQueryString();

        $voidRequests = PosVoidRequest::query()
            ->with(['sale:id,receipt_number,total_amount,status', 'requester:id,name', 'approver:id,name'])
            ->when($activeTab === 'voids' && $like !== null, function ($q) use ($like) {
                $q->where(function ($sub) use ($like) {
                    $sub->where('reason', 'like', $like)
                        ->orWhereHas('sale', fn ($sq) => $sq->where('receipt_number', 'like', $like))
                        ->orWhereHas('requester', fn ($rq) => $rq->where('name', 'like', $like));
                });
            })
            ->when(
                $activeTab === 'voids' && in_array($status, ['pending', 'approved', 'rejected'], true),
                fn ($q) => $q->where('status', $status)
            )
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'voids_per_page'), ['*'], 'voids_page')
            ->withQueryString();

        $recentSales = PosSale::query()
            ->with(['cashier:id,name', 'shift:id,shift_number', 'items.product:id,name,sku'])
            ->when($activeTab === 'sales' && $like !== null, function ($q) use ($like) {
                $q->where(function ($sub) use ($like) {
                    $sub->where('receipt_number', 'like', $like)
                        ->orWhere('customer_name', 'like', $like)
                        ->orWhereHas('cashier', fn ($cq) => $cq->where('name', 'like', $like))
                        ->orWhereHas('shift', fn ($shq) => $shq->where('shift_number', 'like', $like));
                });
            })
            ->when(
                $activeTab === 'sales' && in_array($status, ['completed', 'voided'], true),
                fn ($q) => $q->where('status', $status)
            )
            ->latest()
            ->paginate(PerPage::resolve($request, 10, 'sales_per_page'), ['*'], 'sales_page')
            ->withQueryString();

        $brandingSettings = Schema::hasTable('system_settings')
            ? SystemSetting::query()
                ->whereIn('key', ['school_name', 'school_logo', 'receipt_header', 'receipt_footer'])
                ->pluck('value', 'key')
            : collect();

        return Inertia::render('head/pos/index', [
            'activeTab' => $activeTab,
            'shifts' => $shifts,
            'voidRequests' => $voidRequests,
            'recentSales' => $recentSales,
            'hasOverridePin' => ! empty($request->user()->override_pin),
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
            'branding' => [
                'school_name' => $brandingSettings['school_name'] ?? 'StockSync Academy',
                'school_logo' => $brandingSettings['school_logo'] ?? null,
                'receipt_header' => $brandingSettings['receipt_header'] ?? '',
                'receipt_footer' => $brandingSettings['receipt_footer'] ?? '',
            ],
            'stats' => [
                'today_revenue' => round((float) PosSale::where('status', PosSaleStatus::COMPLETED)->whereBetween('created_at', PhDate::todayRange())->sum('total_amount'), 2),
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
