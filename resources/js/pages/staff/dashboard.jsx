import { Link, usePage } from '@inertiajs/react';
import EmptyState from '../../components/ui/EmptyState';
import {
    Activity,
    ArrowUpRight,
    Banknote,
    ClipboardList,
    Clock,
    Gift,
    LayoutGrid,
    Lock,
    PackagePlus,
    ShoppingCart,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
} from '../../lib/format';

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
            icon: ShoppingCart,
            iconBg: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
        });
    }
    if (perms.can_release_free_supplies) {
        shortcuts.push({
            title: 'Free Kit Releasing',
            desc: `${kpis.claims_today ?? 0} kit(s) released by you today`,
            href: '/staff/free-supplies',
            badge: 'Enabled',
            icon: Gift,
            iconBg: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70',
        });
    }
    if (perms.can_release_dept_requisitions || perms.can_encode_dept_requisitions) {
        shortcuts.push({
            title: 'Dept Requisitions',
            desc: `${kpis.ready_requisitions ?? 0} Head-approved request(s) waiting`,
            href: '/staff/requisitions',
            badge: 'Enabled',
            icon: ClipboardList,
            iconBg: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70',
        });
    }
    if (perms.can_stock_in) {
        shortcuts.push({
            title: 'Stock-In Receiving',
            desc: `${kpis.low_stock_count ?? 0} low-stock item(s) to monitor`,
            href: '/staff/stock-in',
            badge: 'Enabled',
            icon: PackagePlus,
            iconBg: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
        });
    }

    return (
        <AppLayout title="Staff Operations Dashboard">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KpiCard
                    icon={Banknote}
                    tone="emerald"
                    label="My POS Sales Today"
                    value={formatCompactCurrency(kpis.today_sales)}
                    fullValue={formatCurrency(kpis.today_sales)}
                    subtitle={`${formatNumber(kpis.today_tx_count)} receipt(s)`}
                />
                <KpiCard
                    icon={ClipboardList}
                    tone="blue"
                    label="Ready Dept Pickups"
                    value={formatCompactNumber(kpis.ready_requisitions)}
                    fullValue={formatNumber(kpis.ready_requisitions)}
                    subtitle="Head-approved requests"
                />
                <KpiCard
                    icon={Gift}
                    tone="violet"
                    label="Free Kits Released Today"
                    value={formatCompactNumber(kpis.claims_today)}
                    fullValue={formatNumber(kpis.claims_today)}
                    subtitle="Student claims processed"
                />
                <KpiCard
                    icon={Clock}
                    tone={activeShift ? 'emerald' : 'amber'}
                    label="Active Shift Status"
                    value={activeShift ? activeShift.shift_number : 'No Open Shift'}
                    subtitle={
                        activeShift
                            ? `Drawer: ${formatCurrency(activeShift.expected_cash)}`
                            : 'Open in POS Counter'
                    }
                />
            </div>

            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={LayoutGrid}
                    title="My Enabled Operational Modules"
                    subtitle="Quick launch shortcuts assigned by your Operations Head"
                    tone="emerald"
                    compact
                />
                <div className="ss-card-body">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {shortcuts.map((card) => {
                            const Icon = card.icon;
                            return (
                                <Link
                                    key={card.href}
                                    href={card.href}
                                    className="group rounded-2xl bg-white border border-emerald-100/90 hover:border-emerald-400 p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all block"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span
                                            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${card.iconBg}`}
                                        >
                                            <Icon className="h-5 w-5" />
                                        </span>
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                            {card.badge}
                                        </span>
                                    </div>
                                    <div className="mt-3 flex items-center justify-between gap-2">
                                        <span className="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition">
                                            {card.title}
                                        </span>
                                        <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 transition shrink-0" />
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
                                </Link>
                            );
                        })}
                        {shortcuts.length === 0 && (
                            <div className="col-span-full rounded-xl bg-slate-50/70 border border-slate-200/80">
                                <EmptyState
                                    icon={Lock}
                                    tone="amber"
                                    compact
                                    title="No counter modules enabled"
                                    description="Ask your Operations Head to enable POS, Stock-In, Requisitions, or Free Kit Releasing for your account."
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Activity}
                    title="My Recent Activity Log"
                    subtitle="Operations recorded under your account today"
                    tone="blue"
                    compact
                />
                <div className="ss-card-body">
                    <ul className="divide-y divide-slate-100 text-xs">
                        {activity.map((log) => (
                            <li
                                key={log.id}
                                className="py-2.5 flex flex-wrap justify-between gap-2"
                            >
                                <span className="min-w-0 flex-1 break-words">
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
                            <li>
                                <EmptyState
                                    icon={Activity}
                                    tone="slate"
                                    compact
                                    title="No operations recorded today"
                                    description="Your POS checkouts, stock deliveries, and supply releases will appear here as you work."
                                />
                            </li>
                        )}
                    </ul>
                </div>
            </div>
        </AppLayout>
    );
}
