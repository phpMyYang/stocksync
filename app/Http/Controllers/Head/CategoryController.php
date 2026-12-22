<?php

namespace App\Http\Controllers\Head;

use App\Http\Controllers\Controller;
use App\Http\Requests\Inventory\StoreCategoryRequest;
use App\Models\Category;
use App\Services\AuditLogger;
use App\Support\PerPage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $categories = Category::query()
            ->withCount('products')
            ->orderBy('name')
            ->paginate(PerPage::resolve($request, 10))
            ->withQueryString();

        return Inertia::render('head/inventory/categories', [
            'categories' => $categories,
        ]);
    }

    public function store(StoreCategoryRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $category = Category::create([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']),
            'description' => $data['description'] ?? null,
            'is_active' => (bool) ($data['is_active'] ?? true),
        ]);

        AuditLogger::log('inventory', 'created_category', "Created category {$category->name}.", $category);

        return back()->with('success', "Category '{$category->name}' created.");
    }

    public function update(StoreCategoryRequest $request, Category $category): RedirectResponse
    {
        $data = $request->validated();
        $category->update([
            'name' => $data['name'],
            'slug' => Str::slug($data['name']),
            'description' => $data['description'] ?? null,
            'is_active' => (bool) ($data['is_active'] ?? $category->is_active),
        ]);

        AuditLogger::log('inventory', 'updated_category', "Updated category {$category->name}.", $category);

        return back()->with('success', "Category '{$category->name}' updated.");
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->products()->exists()) {
            return back()->with('error', 'Cannot archive category while active products are assigned to it.');
        }

        $category->delete();
        AuditLogger::log('inventory', 'deleted_category', "Moved category {$category->name} to Recycle Bin.", $category);

        return back()->with('warning', "Category '{$category->name}' moved to Recycle Bin.");
    }
}
