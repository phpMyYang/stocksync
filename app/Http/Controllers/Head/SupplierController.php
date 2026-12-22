<?php

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreSupplierRequest;
use App\Models\Supplier;
use App\Services\AuditLogger;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupplierController extends Controller
{
    public function index(Request $request): Response
    {
        $suppliers = Supplier::query()
            ->withCount('stockMovements')
            ->orderBy('name')
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        return Inertia::render('head/inventory/suppliers', [
            'suppliers' => $suppliers,
        ]);
    }

    public function store(StoreSupplierRequest $request): RedirectResponse
    {
        $supplier = Supplier::create([
            ...$request->validated(),
            'is_active' => (bool) $request->boolean('is_active', true),
        ]);

        AuditLogger::log('inventory', 'created_supplier', "Created supplier {$supplier->name}.", $supplier);

        return back()->with('success', "Supplier '{$supplier->name}' added.");
    }

    public function update(StoreSupplierRequest $request, Supplier $supplier): RedirectResponse
    {
        $supplier->update([
            ...$request->validated(),
            'is_active' => (bool) $request->boolean('is_active', $supplier->is_active),
        ]);

        AuditLogger::log('inventory', 'updated_supplier', "Updated supplier {$supplier->name}.", $supplier);

        return back()->with('success', "Supplier '{$supplier->name}' updated.");
    }

    public function destroy(Supplier $supplier): RedirectResponse
    {
        $supplier->delete();
        AuditLogger::log('inventory', 'deleted_supplier', "Moved supplier {$supplier->name} to Recycle Bin.", $supplier);

        return back()->with('warning', "Supplier '{$supplier->name}' moved to Recycle Bin.");
    }
}
