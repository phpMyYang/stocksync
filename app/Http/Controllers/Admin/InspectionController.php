<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\Requisition;
use App\Support\PerPage;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InspectionController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $request->string('tab', 'inventory')->toString();
        $activeTab = in_array($tab, ['inventory', 'pos', 'requisitions', 'free_supplies'], true)
            ? $tab
            : 'inventory';
        $search = trim($request->string('search')->toString());
        $status = $request->string('status')->toString();
        $like = $search !== '' ? '%'.addcslashes($search, '%_\\').'%' : null;
        $perPage = PerPage::resolve($request, 15);

        $data = match ($activeTab) {
            'pos' => PosSale::query()
                ->with([
                    'cashier:id,name,email',
                    'shift:id,shift_number',
                    'schoolYear:id,name',
                    'voidedBy:id,name',
                    'items.product:id,sku,name,unit_of_measure',
                ])
                ->when($like !== null, function ($q) use ($like) {
                    $q->where(function ($sub) use ($like) {
                        $sub->where('receipt_number', 'like', $like)
                            ->orWhere('customer_name', 'like', $like)
                            ->orWhereHas('cashier', fn ($c) => $c->where('name', 'like', $like))
                            ->orWhereHas('shift', fn ($s) => $s->where('shift_number', 'like', $like));
                    });
                })
                ->when(in_array($status, ['completed', 'voided'], true), fn ($q) => $q->where('status', $status))
                ->latest()
                ->paginate($perPage, [
                    'id',
                    'receipt_number',
                    'pos_shift_id',
                    'cashier_id',
                    'school_year_id',
                    'customer_name',
                    'subtotal',
                    'total_amount',
                    'amount_tendered',
                    'change_amount',
                    'status',
                    'voided_at',
                    'voided_by',
                    'created_at',
                ])
                ->withQueryString(),

            'requisitions' => Requisition::query()
                ->with([
                    'department:id,name,code',
                    'schoolYear:id,name',
                    'reviewer:id,name',
                    'releaser:id,name',
                    'items.product:id,sku,name,unit_of_measure',
                ])
                ->when($like !== null, function ($q) use ($like) {
                    $q->where(function ($sub) use ($like) {
                        $sub->where('reference_number', 'like', $like)
                            ->orWhere('requester_name', 'like', $like)
                            ->orWhere('purpose', 'like', $like)
                            ->orWhereHas('department', fn ($d) => $d->where('name', 'like', $like)->orWhere('code', 'like', $like));
                    });
                })
                ->when(
                    in_array($status, ['pending', 'approved', 'partially_approved', 'ready_for_pickup', 'released', 'rejected'], true),
                    fn ($q) => $q->where('status', $status)
                )
                ->latest()
                ->paginate($perPage, [
                    'id',
                    'reference_number',
                    'department_id',
                    'school_year_id',
                    'requester_name',
                    'purpose',
                    'status',
                    'reviewed_by',
                    'reviewed_at',
                    'review_remarks',
                    'released_by',
                    'released_at',
                    'received_by_name',
                    'pickup_verified_via',
                    'created_at',
                ])
                ->withQueryString(),

            'free_supplies' => FreeSupplyCampaign::query()
                ->with([
                    'schoolYear:id,name',
                    'creator:id,name',
                    'items.product:id,sku,name,unit_of_measure',
                ])
                ->withCount('claims')
                ->when($like !== null, function ($q) use ($like) {
                    $q->where(function ($sub) use ($like) {
                        $sub->where('name', 'like', $like)
                            ->orWhere('description', 'like', $like)
                            ->orWhere('target_grade_level', 'like', $like)
                            ->orWhere('target_section', 'like', $like)
                            ->orWhereHas('schoolYear', fn ($sy) => $sy->where('name', 'like', $like));
                    });
                })
                ->when($status === 'active', fn ($q) => $q->where('is_active', true))
                ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
                ->latest()
                ->paginate($perPage, [
                    'id',
                    'name',
                    'description',
                    'school_year_id',
                    'target_grade_level',
                    'target_section',
                    'starts_at',
                    'ends_at',
                    'is_active',
                    'created_by',
                    'created_at',
                ])
                ->withQueryString(),

            default => Product::query()
                ->with(['category:id,name'])
                ->when($like !== null, function ($q) use ($like) {
                    $q->where(function ($sub) use ($like) {
                        $sub->where('sku', 'like', $like)
                            ->orWhere('name', 'like', $like)
                            ->orWhere('barcode', 'like', $like)
                            ->orWhereHas('category', fn ($c) => $c->where('name', 'like', $like));
                    });
                })
                ->when($status === 'active', fn ($q) => $q->where('is_active', true))
                ->when($status === 'inactive', fn ($q) => $q->where('is_active', false))
                ->when($status === 'low_stock', fn ($q) => $q->whereColumn('stock_quantity', '<=', 'min_stock_level')->where('stock_quantity', '>', 0))
                ->when($status === 'out_of_stock', fn ($q) => $q->where('stock_quantity', '<=', 0))
                ->latest()
                ->paginate($perPage, [
                    'id',
                    'sku',
                    'barcode',
                    'name',
                    'description',
                    'category_id',
                    'product_type',
                    'unit_of_measure',
                    'cost_price',
                    'selling_price',
                    'stock_quantity',
                    'min_stock_level',
                    'is_active',
                    'created_at',
                ])
                ->withQueryString(),
        };

        return Inertia::render('admin/inspection/index', [
            'activeTab' => $activeTab,
            'records' => $data,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }
}
