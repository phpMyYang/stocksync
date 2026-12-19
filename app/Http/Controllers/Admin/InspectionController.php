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
        $perPage = PerPage::resolve($request, 15);

        $data = match ($tab) {
            'pos' => PosSale::query()
                ->with(['cashier:id,name', 'shift:id,shift_number'])
                ->latest()
                ->paginate($perPage, ['id', 'receipt_number', 'pos_shift_id', 'cashier_id', 'total_amount', 'status', 'created_at'])
                ->withQueryString(),
            'requisitions' => Requisition::query()
                ->with(['department:id,name,code'])
                ->latest()
                ->paginate($perPage, ['id', 'reference_number', 'department_id', 'requester_name', 'status', 'created_at'])
                ->withQueryString(),
            'free_supplies' => FreeSupplyCampaign::query()
                ->with(['schoolYear:id,name'])
                ->withCount('claims')
                ->latest()
                ->paginate($perPage, ['id', 'name', 'school_year_id', 'target_grade_level', 'is_active', 'created_at'])
                ->withQueryString(),
            default => Product::query()
                ->with(['category:id,name'])
                ->latest()
                ->paginate($perPage, ['id', 'sku', 'name', 'category_id', 'product_type', 'stock_quantity', 'min_stock_level', 'is_active'])
                ->withQueryString(),
        };

        return Inertia::render('admin/inspection/index', [
            'activeTab' => in_array($tab, ['inventory', 'pos', 'requisitions', 'free_supplies'], true) ? $tab : 'inventory',
            'records' => $data,
        ]);
    }
}
