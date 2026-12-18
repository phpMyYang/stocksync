import { Link, usePage } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';

export default function StaffDashboard({ summary = {} }) {
    const { auth } = usePage().props;
    const perms = auth?.permissions || {};
    const kpis = summary.kpis || {};
    const activeShift = summary.active_shift;
    const activity = summary.recent_activity || [];

    const shortcuts = [];
    if (perms.can_access_pos) {
        shortcuts.push({
            title: 'POS Counter',
            desc: activeShift
                ? `Open shift: ${activeShift.shift_number}`
                : 'Open a shift & sell supplies',
            href: '/staff/pos',
            badge: activeShift ? 'Shift Open' : 'Ready',
        });
    }
    if (perms.can_release_free_supplies) {
        shortcuts.push({
            title: 'Free Kit Releasing',
            desc: `${kpis.claims_today ?? 0} kit(s) released by you today`,
            href: '/staff/free-supplies',
            badge: 'Enabled',
        });
    }
    if (perms.can_release_dept_requisitions || perms.can_encode_dept_requisitions) {
        shortcuts.push({
            title: 'Dept Requisitions',
            desc: `${kpis.ready_requisitions ?? 0} Head-approved request(s) waiting`,
            href: '/staff/requisitions',
            badge: 'Enabled',
        });
    }
    if (perms.can_stock_in) {
        shortcuts.push({
            title: 'Stock-In Receiving',
            desc: `${kpis.low_stock_count ?? 0} low-stock item(s) to monitor`,
            href: '/staff/stock-in',
            badge: 'Enabled',
        });
    }

    return (
        <AppLayout title="Staff Operations Dashboard">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        My POS Sales Today
                    </p>
                    <p className="text-2xl font-extrabold font-mono text-emerald-700 mt-1">
                        ₱{Number(kpis.today_sales || 0).toFixed(2)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                        {kpis.today_tx_count ?? 0} receipt(s)
                    </p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Ready Dept Pickups
                    </p>
                    <p className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                        {kpis.ready_requisitions ?? 0}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Head-approved requests</p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Free Kits Released Today
                    </p>
                    <p className="text-2xl font-extrabold font-mono text-slate-900 mt-1">
                        {kpis.claims_today ?? 0}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Student claims processed</p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Active Shift Status
                    </p>
                    <p className="text-lg font-extrabold font-mono text-emerald-700 mt-1">
                        {activeShift ? activeShift.shift_number : 'No Open Shift'}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                        {activeShift
                            ? `Drawer: ₱${Number(activeShift.expected_cash).toFixed(2)}`
                            : 'Open in POS Counter'}
                    </p>
                </div>
            </div>

            <div className="mb-6">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
                    My Enabled Operational Modules
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {shortcuts.map((card) => (
                        <Link
                            key={card.href}
                            href={card.href}
                            className="rounded-xl bg-white border border-emerald-100 hover:border-emerald-400 p-4 transition block"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-sm text-slate-900">
                                    {card.title}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                    {card.badge}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1.5">{card.desc}</p>
                        </Link>
                    ))}
                    {shortcuts.length === 0 && (
                        <div className="col-span-full rounded-xl bg-white border border-emerald-100 p-6 text-sm text-slate-500">
                            No counter modules are currently enabled for your account. Contact your
                            Operations Head.
                        </div>
                    )}
                </div>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 p-5">
                <h2 className="text-sm font-bold text-slate-900 mb-3">My Recent Activity Log</h2>
                <ul className="divide-y divide-slate-100 text-xs">
                    {activity.map((log) => (
                        <li key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                            <span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono text-[10px] mr-1.5">
                                    {log.module}
                                </span>
                                <span className="text-slate-700">{log.description}</span>
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                                {String(log.created_at).replace('T', ' ').slice(5, 16)}
                            </span>
                        </li>
                    ))}
                    {activity.length === 0 && (
                        <li className="py-3 text-slate-400">No operations recorded yet today.</li>
                    )}
                </ul>
            </div>
        </AppLayout>
    );
}
