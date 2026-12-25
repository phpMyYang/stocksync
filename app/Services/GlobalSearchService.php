<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\ActivityLog;
use App\Models\PosSale;
use App\Models\Product;
use App\Models\User;
use App\Services\Search\HeadGlobalSearch;
use App\Services\Search\StaffGlobalSearch;

class GlobalSearchService
{
    public function __construct(
        private readonly HeadGlobalSearch $headSearch = new HeadGlobalSearch,
        private readonly StaffGlobalSearch $staffSearch = new StaffGlobalSearch,
    ) {}

    public function search(User $user, string $rawQuery): array
    {
        $query = trim($rawQuery);
        if (mb_strlen($query) < 2) {
            return [];
        }

        $like = '%'.addcslashes($query, '%_\\').'%';

        return match ($user->role) {
            UserRole::ADMIN => $this->searchForAdmin($like),
            UserRole::HEAD => $this->headSearch->search($like),
            default => $this->staffSearch->search($user, $like),
        };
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
}
