import { Link } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import SalesTrendChart from '../../components/analytics/SalesTrendChart';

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
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    Active Term: {analytics.active_school_year || 'Not Set'}
                </span>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/head/reports"
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2"
                    >
                        Open Reports &amp; Exports
                    </Link>
                    <Link
                        href="/head/staff"
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2"
                    >
                        Staff Permission Matrix
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        POS Sales Today
                    </p>
                    <p className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
                        ₱
                        {Number(kpis.today_sales || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                        })}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                        Month-to-date: ₱
                        {Number(kpis.month_sales || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                        })}
                    </p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Inventory Valuation
                    </p>
                    <p className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                        ₱
                        {Number(kpis.inventory_valuation || 0).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                        })}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">Active catalog at unit cost</p>
                </div>

                <div className="rounded-xl bg-white border border-amber-200 p-4">
                    <p className="text-xs font-semibold uppercase text-amber-600">
                        Low / Out of Stock
                    </p>
                    <p className="text-2xl font-extrabold font-mono text-amber-700 mt-1">
                        {kpis.low_stock_count ?? 0}
                    </p>
                    <Link
                        href="/head/inventory/products?stock_state=low"
                        className="text-[11px] font-semibold text-amber-700 hover:underline mt-1 inline-block"
                    >
                        Review catalog alerts →
                    </Link>
                </div>

                <div className="rounded-xl bg-white border border-blue-200 p-4">
                    <p className="text-xs font-semibold uppercase text-blue-600">Action Queue</p>
                    <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px]">
                        <Link
                            href="/head/requisitions?status=pending"
                            className="text-slate-700 hover:text-emerald-700"
                        >
                            Reqs:{' '}
                            <strong className="font-mono">{kpis.pending_requisitions ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/inventory/adjustments?status=pending"
                            className="text-slate-700 hover:text-emerald-700"
                        >
                            Adj:{' '}
                            <strong className="font-mono">{kpis.pending_adjustments ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/pos?tab=voids"
                            className="text-slate-700 hover:text-emerald-700"
                        >
                            Voids: <strong className="font-mono">{kpis.pending_voids ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/pos?tab=shifts"
                            className="text-slate-700 hover:text-emerald-700"
                        >
                            Shifts:{' '}
                            <strong className="font-mono">{kpis.unverified_shifts ?? 0}</strong>
                        </Link>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="lg:col-span-2">
                    <SalesTrendChart data={analytics.sales_trend || []} />
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                        Free Supplies Progress
                    </h2>
                    <div className="space-y-3.5">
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
                                        className="h-full bg-emerald-600"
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
                            <p className="text-xs text-slate-500">
                                No active free supply campaigns.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">
                        Top Selling School Supplies (30d)
                    </h2>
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
                            <li className="py-3 text-slate-400">No POS sales in last 30 days.</li>
                        )}
                    </ul>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">
                        Most Requested Office Supplies (30d)
                    </h2>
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
                            <li className="py-3 text-slate-400">
                                No department requests in last 30 days.
                            </li>
                        )}
                    </ul>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">Low-Stock Watchlist</h2>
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
                            <li className="py-3 text-emerald-700">
                                All active items are above minimum stock levels.
                            </li>
                        )}
                    </ul>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">
                        Active POS Shifts ({openShifts.length})
                    </h2>
                    <ul className="divide-y divide-slate-100 text-xs">
                        {openShifts.map((sh) => (
                            <li key={sh.id} className="py-2.5">
                                <div className="flex justify-between">
                                    <strong className="text-slate-900">{sh.user?.name}</strong>
                                    <span className="font-mono text-emerald-700 font-bold">
                                        ₱{Number(sh.expected_cash).toFixed(2)}
                                    </span>
                                </div>
                                <div className="font-mono text-[11px] text-slate-400">
                                    {sh.shift_number} · Opened {String(sh.opened_at).slice(11, 16)}
                                </div>
                            </li>
                        ))}
                        {openShifts.length === 0 && (
                            <li className="py-3 text-slate-400">No open POS shifts right now.</li>
                        )}
                    </ul>
                </div>

                <div className="lg:col-span-2 rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-sm font-bold text-slate-900 mb-3">
                        Live Staff Activity Monitor
                    </h2>
                    <ul className="divide-y divide-slate-100 text-xs">
                        {staffActivity.map((log) => (
                            <li key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                                <span>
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
                            <li className="py-3 text-slate-400">
                                No recent staff operations logged yet.
                            </li>
                        )}
                    </ul>
                </div>
            </div>
        </AppLayout>
    );
}
