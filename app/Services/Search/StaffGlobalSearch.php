<?php

namespace App\Services\Search;

use App\Enums\ProductType;
use App\Enums\RequisitionStatus;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\Requisition;
use App\Models\SchoolYear;
use App\Models\Student;
use App\Models\User;

class StaffGlobalSearch
{
    public function search(User $user, string $like): array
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
