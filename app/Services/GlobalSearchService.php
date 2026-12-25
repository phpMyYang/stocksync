<?php

namespace App\Services;

use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\Category;
use App\Models\Department;
use App\Models\FreeSupplyCampaign;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\Supplier;
use App\Models\User;

class GlobalSearchService
{
    public function search(User $user, string $rawQuery): array
    {
        $query = trim($rawQuery);
        if (mb_strlen($query) < 2) {
            return [];
        }

        $like = '%'.addcslashes($query, '%_\\').'%';

        return match ($user->role) {
            UserRole::ADMIN => $this->searchForAdmin($like),
            UserRole::HEAD => $this->searchForHead($like),
            default => $this->searchForStaff($user, $like),
        };
    }

    private function searchForHead(string $like): array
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

    private function searchForAdmin(string $like): array
    {
        $groups = [];

        $accounts = User::query()
            ->whereIn('role', [UserRole::ADMIN, UserRole::HEAD])
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)->orWhere('email', 'like', $like);
            })
            ->orderBy('name')
            ->limit(5)
            ->get(['id', 'name', 'email', 'role', 'is_active']);

        if ($accounts->isNotEmpty()) {
            $groups[] = [
                'key' => 'accounts',
                'label' => 'Core Accounts',
                'items' => $accounts->map(fn (User $u) => [
                    'id' => "acc-{$u->id}",
                    'title' => $u->name,
                    'subtitle' => $u->email,
                    'badge' => strtoupper((string) $u->role?->value),
                    'href' => '/admin/accounts?search='.urlencode($u->email),
                    'icon' => 'user',
                ])->all(),
            ];
        }

        $logs = ActivityLog::query()
            ->with('user:id,name')
            ->where(function ($q) use ($like) {
                $q->where('description', 'like', $like)
                    ->orWhere('action', 'like', $like)
                    ->orWhere('module', 'like', $like)
                    ->orWhere('ip_address', 'like', $like);
            })
            ->latest()
            ->limit(5)
            ->get(['id', 'user_id', 'module', 'action', 'description', 'ip_address']);

        if ($logs->isNotEmpty()) {
            $groups[] = [
                'key' => 'audit_logs',
                'label' => 'Audit Trail Entries',
                'items' => $logs->map(fn (ActivityLog $l) => [
                    'id' => "log-{$l->id}",
                    'title' => $l->description,
                    'subtitle' => trim(($l->user?->name ?? 'System')." · {$l->module} / {$l->action}"),
                    'badge' => $l->ip_address ?: 'Log',
                    'href' => '/admin/audit-logs?search='.urlencode($l->action),
                    'icon' => 'audit',
                ])->all(),
            ];
        }

        $products = Product::query()
            ->where(function ($q) use ($like) {
                $q->where('name', 'like', $like)->orWhere('sku', 'like', $like);
            })
            ->orderBy('name')
            ->limit(4)
            ->get(['id', 'sku', 'name', 'stock_quantity']);

        if ($products->isNotEmpty()) {
            $groups[] = [
                'key' => 'inspection_inventory',
                'label' => 'Support Inspection: Inventory',
                'items' => $products->map(fn (Product $p) => [
                    'id' => "insp-prod-{$p->id}",
                    'title' => $p->name,
                    'subtitle' => "SKU: {$p->sku} (Read-only inspection)",
                    'badge' => "Stock: {$p->stock_quantity}",
                    'href' => '/admin/inspection?tab=inventory&search='.urlencode($p->sku),
                    'icon' => 'package',
                ])->all(),
            ];
        }

        $sales = PosSale::query()
            ->where('receipt_number', 'like', $like)
            ->latest()
            ->limit(4)
            ->get(['id', 'receipt_number', 'total_amount', 'status']);

        if ($sales->isNotEmpty()) {
            $groups[] = [
                'key' => 'inspection_pos',
                'label' => 'Support Inspection: POS Sales',
                'items' => $sales->map(fn (PosSale $s) => [
                    'id' => "insp-sale-{$s->id}",
                    'title' => $s->receipt_number,
                    'subtitle' => 'Read-only POS inspection',
                    'badge' => '₱'.number_format((float) $s->total_amount, 2),
                    'href' => '/admin/inspection?tab=pos&search='.urlencode($s->receipt_number),
                    'icon' => 'receipt',
                ])->all(),
            ];
        }

        return $groups;
    }

    private function searchForStaff(User $user, string $like): array
    {
        $user->loadMissing('staffPermissions');
        $perms = $user->staffPermissions;
        $groups = [];

        if ($perms?->can_access_pos) {
            $posProducts = Product::query()
                ->where('is_active', true)
                ->where('product_type', ProductType::SCHOOL_SUPPLY_SALE)
                ->where(function ($q) use ($like) {
                    $q->where('name', 'like', $like)
                        ->orWhere('sku', 'like', $like)
                        ->orWhere('barcode', 'like', $like);
                })
                ->orderBy('name')
                ->limit(5)
                ->get(['id', 'sku', 'name', 'selling_price', 'stock_quantity']);

            if ($posProducts->isNotEmpty()) {
                $groups[] = [
                    'key' => 'pos_products',
                    'label' => 'POS School Supplies',
                    'items' => $posProducts->map(fn (Product $p) => [
                        'id' => "pos-prod-{$p->id}",
                        'title' => $p->name,
                        'subtitle' => "{$p->sku} · Stock: {$p->stock_quantity}",
                        'badge' => '₱'.number_format((float) $p->selling_price, 2),
                        'href' => '/staff/pos?search='.urlencode($p->sku ?: $p->name),
                        'icon' => 'pos',
                    ])->all(),
                ];
            }
        }

        if ($perms?->can_stock_in) {
            $stockProducts = Product::query()
                ->where('is_active', true)
                ->where(function ($q) use ($like) {
                    $q->where('name', 'like', $like)
                        ->orWhere('sku', 'like', $like)
                        ->orWhere('barcode', 'like', $like);
                })
                ->orderBy('name')
                ->limit(5)
                ->get(['id', 'sku', 'name', 'stock_quantity', 'min_stock_level']);

            if ($stockProducts->isNotEmpty()) {
                $groups[] = [
                    'key' => 'stock_products',
                    'label' => 'Stock-In Catalog',
                    'items' => $stockProducts->map(fn (Product $p) => [
                        'id' => "stock-prod-{$p->id}",
                        'title' => $p->name,
                        'subtitle' => "SKU: {$p->sku}",
                        'badge' => "{$p->stock_quantity} / {$p->min_stock_level}",
                        'href' => '/staff/stock-in?search='.urlencode($p->sku ?: $p->name),
                        'icon' => 'package',
                    ])->all(),
                ];
            }
        }

        if ($perms?->can_release_free_supplies) {
            $activeSyId = SchoolYear::query()->where('is_active', true)->value('id');
            $students = Student::query()
                ->when($activeSyId, fn ($q) => $q->where('school_year_id', $activeSyId))
                ->where('is_active', true)
                ->where(function ($q) use ($like) {
                    $q->where('student_number', 'like', $like)
                        ->orWhere('lrn', 'like', $like)
                        ->orWhere('first_name', 'like', $like)
                        ->orWhere('last_name', 'like', $like);
                })
                ->orderBy('last_name')
                ->limit(5)
                ->get(['id', 'student_number', 'lrn', 'first_name', 'last_name', 'suffix', 'grade_level', 'strand', 'section']);

            if ($students->isNotEmpty()) {
                $groups[] = [
                    'key' => 'free_students',
                    'label' => 'Free Kit Eligible Students',
                    'items' => $students->map(fn (Student $s) => [
                        'id' => "free-stu-{$s->id}",
                        'title' => "{$s->last_name}, {$s->first_name}",
                        'subtitle' => "{$s->student_number} · {$s->grade_level} — {$s->section}",
                        'badge' => 'Release Kit',
                        'href' => '/staff/free-supplies?search='.urlencode($s->student_number).'&student_id='.urlencode($s->id),
                        'icon' => 'student',
                    ])->all(),
                ];
            }
        }

        $canReleaseReq = (bool) ($perms?->can_release_dept_requisitions ?? false);
        $canEncodeReq = (bool) ($perms?->can_encode_dept_requisitions ?? false);

        if ($canReleaseReq || $canEncodeReq) {
            $reqs = Requisition::query()
                ->with('department:id,name')
                ->where(function ($scope) use ($canReleaseReq, $canEncodeReq, $user) {
                    if ($canReleaseReq) {
                        $scope->orWhereIn('status', [
                            RequisitionStatus::APPROVED,
                            RequisitionStatus::PARTIALLY_APPROVED,
                            RequisitionStatus::READY_FOR_PICKUP,
                        ])->orWhere('released_by', $user->id);
                    }
                    if ($canEncodeReq) {
                        $scope->orWhere('encoded_by', $user->id);
                    }
                })
                ->where(function ($q) use ($like) {
                    $q->where('reference_number', 'like', $like)
                        ->orWhere('requester_name', 'like', $like);
                })
                ->latest()
                ->limit(4)
                ->get(['id', 'department_id', 'reference_number', 'requester_name', 'status']);

            if ($reqs->isNotEmpty()) {
                $groups[] = [
                    'key' => 'staff_requisitions',
                    'label' => 'Department Requisitions',
                    'items' => $reqs->map(fn (Requisition $r) => [
                        'id' => "sreq-{$r->id}",
                        'title' => $r->reference_number,
                        'subtitle' => trim(($r->department?->name ?? 'Department')." · {$r->requester_name}"),
                        'badge' => str_replace('_', ' ', (string) $r->status?->value),
                        'href' => '/staff/requisitions?search='.urlencode($r->reference_number),
                        'icon' => 'requisition',
                    ])->all(),
                ];
            }
        }

        $mySales = PosSale::query()
            ->where('cashier_id', $user->id)
            ->where(function ($q) use ($like) {
                $q->where('receipt_number', 'like', $like)
                    ->orWhere('customer_name', 'like', $like);
            })
            ->latest()
            ->limit(4)
            ->get(['id', 'receipt_number', 'customer_name', 'total_amount']);

        if ($mySales->isNotEmpty()) {
            $groups[] = [
                'key' => 'my_receipts',
                'label' => 'My POS Receipts',
                'items' => $mySales->map(fn (PosSale $s) => [
                    'id' => "my-sale-{$s->id}",
                    'title' => $s->receipt_number,
                    'subtitle' => $s->customer_name ?: 'Walk-in student',
                    'badge' => '₱'.number_format((float) $s->total_amount, 2),
                    'href' => '/staff/shifts?sale_search='.urlencode($s->receipt_number),
                    'icon' => 'receipt',
                ])->all(),
            ];
        }

        return $groups;
    }
}
