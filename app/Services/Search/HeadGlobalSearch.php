<?php

namespace App\Services\Search;

use App\Enums\UserRole;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\Student;
use App\Models\Supplier;
use App\Models\User;

class HeadGlobalSearch
{
    public function search(string $like): array
    {
        $groups = [];

        $products = Product::query()
            ->with('category:id,name')
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)
                    ->orWhere('sku', 'like', $like)
                    ->orWhere('barcode', 'like', $like);
            })
            ->orderBy('name')
            ->limit(5)
            ->get(['id', 'category_id', 'sku', 'barcode', 'name', 'stock_quantity', 'unit_of_measure']);

        if ($products->isNotEmpty()) {
            $groups[] = [
                'key' => 'products',
                'label' => 'Master Catalog Products',
                'items' => $products->map(fn (Product $p) => [
                    'id' => "product-{$p->id}",
                    'title' => $p->name,
                    'subtitle' => trim("{$p->sku} · ".($p->category?->name ?? 'Uncategorized')),
                    'badge' => "Stock: {$p->stock_quantity} {$p->unit_of_measure}",
                    'href' => '/head/inventory/products?search='.urlencode($p->sku ?: $p->name),
                    'icon' => 'package',
                ])->all(),
            ];
        }

        $students = Student::query()
            ->where(function ($q) use ($like) {
                $q->where('student_number', 'like', $like)
                    ->orWhere('lrn', 'like', $like)
                    ->orWhere('first_name', 'like', $like)
                    ->orWhere('last_name', 'like', $like)
                    ->orWhere('grade_level', 'like', $like)
                    ->orWhere('strand', 'like', $like)
                    ->orWhere('section', 'like', $like);
            })
            ->orderBy('last_name')
            ->limit(5)
            ->get(['id', 'student_number', 'lrn', 'first_name', 'middle_name', 'last_name', 'suffix', 'grade_level', 'strand', 'section']);

        if ($students->isNotEmpty()) {
            $groups[] = [
                'key' => 'students',
                'label' => 'Students',
                'items' => $students->map(fn (Student $s) => [
                    'id' => "student-{$s->id}",
                    'title' => "{$s->last_name}, {$s->first_name}",
                    'subtitle' => "{$s->student_number} · {$s->grade_level} — {$s->section}",
                    'badge' => 'Student',
                    'href' => '/head/students?search='.urlencode($s->student_number),
                    'icon' => 'student',
                ])->all(),
            ];
        }

        $requisitions = Requisition::query()
            ->with('department:id,name,code')
            ->where(function ($q) use ($like) {
                $q->where('reference_number', 'like', $like)
                    ->orWhere('requester_name', 'like', $like)
                    ->orWhere('purpose', 'like', $like);
            })
            ->latest()
            ->limit(5)
            ->get(['id', 'department_id', 'reference_number', 'requester_name', 'status']);

        if ($requisitions->isNotEmpty()) {
            $groups[] = [
                'key' => 'requisitions',
                'label' => 'Department Requisitions',
                'items' => $requisitions->map(fn (Requisition $r) => [
                    'id' => "req-{$r->id}",
                    'title' => $r->reference_number,
                    'subtitle' => trim(($r->department?->name ?? 'Department')." · {$r->requester_name}"),
                    'badge' => str_replace('_', ' ', (string) $r->status?->value),
                    'href' => '/head/requisitions?search='.urlencode($r->reference_number),
                    'icon' => 'requisition',
                ])->all(),
            ];
        }

        $departments = Department::query()
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)
                    ->orWhere('code', 'like', $like)
                    ->orWhere('contact_person', 'like', $like);
            })
            ->orderBy('name')
            ->limit(4)
            ->get(['id', 'name', 'code', 'contact_person']);

        if ($departments->isNotEmpty()) {
            $groups[] = [
                'key' => 'departments',
                'label' => 'Departments',
                'items' => $departments->map(fn (Department $d) => [
                    'id' => "dept-{$d->id}",
                    'title' => $d->name,
                    'subtitle' => $d->contact_person ? "{$d->code} · {$d->contact_person}" : $d->code,
                    'badge' => 'Department',
                    'href' => '/head/departments',
                    'icon' => 'department',
                ])->all(),
            ];
        }

        $sales = PosSale::query()
            ->where(function ($q) use ($like) {
                $q->where('receipt_number', 'like', $like)
                    ->orWhere('customer_name', 'like', $like);
            })
            ->latest()
            ->limit(4)
            ->get(['id', 'receipt_number', 'customer_name', 'total_amount', 'status']);

        if ($sales->isNotEmpty()) {
            $groups[] = [
                'key' => 'sales',
                'label' => 'POS Receipts',
                'items' => $sales->map(fn (PosSale $s) => [
                    'id' => "sale-{$s->id}",
                    'title' => $s->receipt_number,
                    'subtitle' => $s->customer_name ?: 'Walk-in student',
                    'badge' => '₱'.number_format((float) $s->total_amount, 2),
                    'href' => '/head/pos?tab=sales',
                    'icon' => 'receipt',
                ])->all(),
            ];
        }

        $suppliers = Supplier::query()
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)
                    ->orWhere('contact_person', 'like', $like)
                    ->orWhere('email', 'like', $like);
            })
            ->orderBy('name')
            ->limit(4)
            ->get(['id', 'name', 'contact_person', 'phone']);

        if ($suppliers->isNotEmpty()) {
            $groups[] = [
                'key' => 'suppliers',
                'label' => 'Suppliers',
                'items' => $suppliers->map(fn (Supplier $sup) => [
                    'id' => "sup-{$sup->id}",
                    'title' => $sup->name,
                    'subtitle' => trim(($sup->contact_person ?: 'No contact').($sup->phone ? " · {$sup->phone}" : '')),
                    'badge' => 'Supplier',
                    'href' => '/head/inventory/suppliers',
                    'icon' => 'supplier',
                ])->all(),
            ];
        }

        $categories = Category::query()
            ->where('name', 'like', $like)
            ->orderBy('name')
            ->limit(4)
            ->get(['id', 'name', 'description']);

        if ($categories->isNotEmpty()) {
            $groups[] = [
                'key' => 'categories',
                'label' => 'Categories',
                'items' => $categories->map(fn (Category $cat) => [
                    'id' => "cat-{$cat->id}",
                    'title' => $cat->name,
                    'subtitle' => $cat->description ?: 'Inventory category',
                    'badge' => 'Category',
                    'href' => '/head/inventory/categories',
                    'icon' => 'category',
                ])->all(),
            ];
        }

        $campaigns = FreeSupplyCampaign::query()
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)
                    ->orWhere('target_grade_level', 'like', $like);
            })
            ->latest()
            ->limit(4)
            ->get(['id', 'name', 'target_grade_level', 'is_active']);

        if ($campaigns->isNotEmpty()) {
            $groups[] = [
                'key' => 'campaigns',
                'label' => 'Free Supply Campaigns',
                'items' => $campaigns->map(fn (FreeSupplyCampaign $c) => [
                    'id' => "camp-{$c->id}",
                    'title' => $c->name,
                    'subtitle' => $c->target_grade_level ? "Target: {$c->target_grade_level}" : 'All Grade Levels',
                    'badge' => $c->is_active ? 'Active' : 'Inactive',
                    'href' => '/head/free-supplies',
                    'icon' => 'gift',
                ])->all(),
            ];
        }

        $staff = User::query()
            ->where('role', UserRole::STAFF)
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)->orWhere('email', 'like', $like);
            })
            ->orderBy('name')
            ->limit(4)
            ->get(['id', 'name', 'email', 'is_active']);

        if ($staff->isNotEmpty()) {
            $groups[] = [
                'key' => 'staff',
                'label' => 'Staff Accounts',
                'items' => $staff->map(fn (User $u) => [
                    'id' => "staff-{$u->id}",
                    'title' => $u->name,
                    'subtitle' => $u->email,
                    'badge' => $u->is_active ? 'Active' : 'Inactive',
                    'href' => '/head/staff',
                    'icon' => 'user',
                ])->all(),
            ];
        }

        return $groups;
    }
}
