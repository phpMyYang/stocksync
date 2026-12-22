import { Link } from '@inertiajs/react';
import EmptyState from '../../components/ui/EmptyState';
import {
    Activity,
    AlertTriangle,
    Banknote,
    BarChart3,
    Boxes,
    Calendar,
    CheckCircle2,
    ClipboardList,
    Clock,
    Flame,
    Gift,
    ListChecks,
    Plus,
    ShieldCheck,
    ShoppingBag,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import SalesTrendChart from '../../components/analytics/SalesTrendChart';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
} from '../../lib/format';

export default function HeadDashboard({ analytics = {} }) {
    const kpis = analytics.kpis || {};
    const lowStock = analytics.low_stock_items || [];
    const topSelling = analytics.top_selling || [];
    const topRequested = analytics.top_requested || [];
    const campaigns = analytics.campaigns || [];
    const openShifts = analytics.open_shifts || [];
    const staffActivity = analytics.staff_activity || [];

    return (
        <AppLayout title="Head Executive Dashboard">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200/70">
                    <Calendar className="h-3.5 w-3.5" />
                    Active Term: {analytics.active_school_year || 'Not Set'}
                </span>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/head/reports"
                        className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <BarChart3 className="h-3.5 w-3.5" />
                        Open Reports &amp; Exports
                    </Link>
                    <Link
                        href="/head/staff"
                        className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Staff Permission Matrix
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KpiCard
                    icon={Banknote}
                    tone="emerald"
                    label="POS Sales Today"
                    value={formatCompactCurrency(kpis.today_sales)}
                    fullValue={formatCurrency(kpis.today_sales)}
                    subtitle={`Month-to-date: ${formatCompactCurrency(kpis.month_sales)}`}
                    fullSubtitle={`Month-to-date: ${formatCurrency(kpis.month_sales)}`}
                />

                <KpiCard
                    icon={Boxes}
                    tone="slate"
                    label="Inventory Valuation"
                    value={formatCompactCurrency(kpis.inventory_valuation)}
                    fullValue={formatCurrency(kpis.inventory_valuation)}
                    subtitle="Active catalog at unit cost"
                />

                <KpiCard
                    icon={AlertTriangle}
                    tone="amber"
                    label="Low / Out of Stock"
                    value={formatCompactNumber(kpis.low_stock_count)}
                    fullValue={formatNumber(kpis.low_stock_count)}
                    href="/head/inventory/products?stock_state=low"
                    subtitle="Review catalog alerts"
                />

                <KpiCard icon={ListChecks} tone="blue" label="Action Queue">
                    <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                        <Link
                            href="/head/requisitions?status=pending"
                            className="rounded-lg bg-slate-50 hover:bg-emerald-50 px-2 py-1 text-slate-700 hover:text-emerald-800 transition"
                        >
                            Reqs:{' '}
                            <strong className="font-mono">{kpis.pending_requisitions ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/inventory/adjustments?status=pending"
                            className="rounded-lg bg-slate-50 hover:bg-emerald-50 px-2 py-1 text-slate-700 hover:text-emerald-800 transition"
                        >
                            Adj:{' '}
                            <strong className="font-mono">{kpis.pending_adjustments ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/pos?tab=voids"
                            className="rounded-lg bg-slate-50 hover:bg-emerald-50 px-2 py-1 text-slate-700 hover:text-emerald-800 transition"
                        >
                            Voids: <strong className="font-mono">{kpis.pending_voids ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/pos?tab=shifts"
                            className="rounded-lg bg-slate-50 hover:bg-emerald-50 px-2 py-1 text-slate-700 hover:text-emerald-800 transition"
                        >
                            Shifts:{' '}
                            <strong className="font-mono">{kpis.unverified_shifts ?? 0}</strong>
                        </Link>
                    </div>
                </KpiCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="lg:col-span-2">
                    <SalesTrendChart data={analytics.sales_trend || []} />
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Gift}
                        title="Free Supplies Progress"
                        subtitle="Active student kit completion"
                        tone="emerald"
                    />
                    <div className="ss-card-body space-y-3.5">
                        {campaigns.map((c) => (
                            <div key={c.id}>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="font-semibold text-slate-800 truncate pr-2">
                                        {c.name}
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700">
                                        {c.completion_rate}%
                                    </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                        className="h-full bg-emerald-600 rounded-full"
                                        style={{
                                            width: `${Math.min(100, Number(c.completion_rate || 0))}%`,
                                        }}
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    {c.claimed} claimed · {c.partial} partial / {c.total_eligible}{' '}
                                    eligible
                                </p>
                            </div>
                        ))}
                        {campaigns.length === 0 && (
                            <EmptyState
                                icon={Gift}
                                tone="emerald"
                                compact
                                title="No active campaigns"
                                description="Create a free student supply kit campaign to track claiming progress here."
                                action={{
                                    label: 'Create Campaign',
                                    icon: Plus,
                                    variant: 'secondary',
                                    href: '/head/free-supplies',
                                }}
                            />
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ShoppingBag}
                        title="Top Selling Supplies (30d)"
                        tone="emerald"
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {topSelling.map((item) => (
                                <li key={item.sku} className="py-2 flex justify-between gap-2">
                                    <span className="truncate font-medium text-slate-800">
                                        {item.name}
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700 shrink-0">
                                        {item.total_qty} sold
                                    </span>
                                </li>
                            ))}
                            {topSelling.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={ShoppingBag}
                                        tone="slate"
                                        compact
                                        title="No POS sales yet"
                                        description="Top-selling school supplies from the last 30 days will rank here."
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ClipboardList}
                        title="Most Requested Office Supplies"
                        tone="blue"
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {topRequested.map((item) => (
                                <li key={item.sku} className="py-2 flex justify-between gap-2">
                                    <span className="truncate font-medium text-slate-800">
                                        {item.name}
                                    </span>
                                    <span className="font-mono font-semibold text-slate-700 shrink-0">
                                        {item.total_req} req / {item.total_rel} rel
                                    </span>
                                </li>
                            ))}
                            {topRequested.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={ClipboardList}
                                        tone="slate"
                                        compact
                                        title="No department requests yet"
                                        description="Most requested office supplies over the last 30 days will appear here."
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Flame}
                        title="Low-Stock Watchlist"
                        tone={lowStock.length > 0 ? 'rose' : 'emerald'}
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {lowStock.map((p) => (
                                <li key={p.id} className="py-2 flex justify-between gap-2">
                                    <span className="truncate font-medium text-slate-800">
                                        {p.name}
                                    </span>
                                    <span className="font-mono font-bold text-rose-700 shrink-0">
                                        {p.stock_quantity} / {p.min_stock_level}
                                    </span>
                                </li>
                            ))}
                            {lowStock.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={CheckCircle2}
                                        tone="emerald"
                                        compact
                                        title="Stock levels are healthy"
                                        description="All active catalog items are currently above their minimum stock threshold."
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Clock}
                        title={`Active POS Shifts (${openShifts.length})`}
                        tone="amber"
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {openShifts.map((sh) => (
                                <li key={sh.id} className="py-2.5">
                                    <div className="flex justify-between gap-2">
                                        <strong className="text-slate-900 truncate">
                                            {sh.user?.name}
                                        </strong>
                                        <span className="ss-money text-emerald-700 font-bold shrink-0">
                                            {formatCurrency(sh.expected_cash)}
                                        </span>
                                    </div>
                                    <div className="font-mono text-[11px] text-slate-400">
                                        {sh.shift_number} · Opened{' '}
                                        {String(sh.opened_at).slice(11, 16)}
                                    </div>
                                </li>
                            ))}
                            {openShifts.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={Clock}
                                        tone="slate"
                                        compact
                                        title="No active POS shifts"
                                        description="Open cashier shifts and expected drawer cash will display here live."
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>

                <div className="lg:col-span-2 ss-card overflow-hidden">
                    <CardHeader
                        icon={Activity}
                        title="Live Staff Activity Monitor"
                        tone="violet"
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {staffActivity.map((log) => (
                                <li
                                    key={log.id}
                                    className="py-2 flex flex-wrap justify-between gap-2"
                                >
                                    <span className="min-w-0 flex-1 break-words">
                                        <strong className="text-slate-900">{log.user?.name}</strong>{' '}
                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono text-[10px]">
                                            {log.module}
                                        </span>{' '}
                                        <span className="text-slate-600">{log.description}</span>
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-400">
                                        {String(log.created_at).replace('T', ' ').slice(5, 16)}
                                    </span>
                                </li>
                            ))}
                            {staffActivity.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={Activity}
                                        tone="slate"
                                        compact
                                        title="No staff activity yet"
                                        description="Recent cashier checkouts, stock-ins, and kit releases will stream here."
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
