<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\Requisition;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InspectionController extends Controller
{
    public function index(Request $request): Response
    {
        $tab = $request->string('tab', 'inventory')->toString();

        $data = match ($tab) {
            'pos' => PosSale::query()
                ->with(['cashier:id,name', 'shift:id,shift_number'])
                ->latest()
                ->limit(30)
                ->get(['id', 'receipt_number', 'pos_shift_id', 'cashier_id', 'total_amount', 'status', 'created_at']),
            'requisitions' => Requisition::query()
                ->with(['department:id,name,code'])
                ->latest()
                ->limit(30)
                ->get(['id', 'reference_number', 'department_id', 'requester_name', 'status', 'created_at']),
            'free_supplies' => FreeSupplyCampaign::query()
                ->with(['schoolYear:id,name'])
                ->withCount('claims')
                ->latest()
                ->limit(30)
                ->get(['id', 'name', 'school_year_id', 'target_grade_level', 'is_active', 'created_at']),
            default => Product::query()
                ->with(['category:id,name'])
                ->latest()
                ->limit(30)
                ->get(['id', 'sku', 'name', 'category_id', 'product_type', 'stock_quantity', 'min_stock_level', 'is_active']),
        };

        return Inertia::render('admin/inspection/index', [
            'activeTab' => in_array($tab, ['inventory', 'pos', 'requisitions', 'free_supplies'], true) ? $tab : 'inventory',
            'records' => $data,
        ]);
    }
}
