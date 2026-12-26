import { useMemo, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    Banknote,
    ClipboardList,
    Clock,
    Gift,
    LayoutGrid,
    Lock,
    PackagePlus,
    Search,
    ShoppingCart,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import PremiumSelect from '../../components/ui/PremiumSelect';
import { ClientPagination } from '../../components/ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
    formatShortDateTime,
} from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StaffDashboard({ summary = {} }) {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const perms = auth?.permissions || {};
    const kpis = summary.kpis || {};
    const activeShift = summary.active_shift;
    const activity = summary.recent_activity || [];
    const [activitySearch, setActivitySearch] = useState('');
    const [activityModule, setActivityModule] = useState('');
    const activityModuleOptions = useMemo(
        () => [
            { value: '', label: t('head.dash.activity_all_modules') },
            ...[...new Set(activity.map((log) => log.module).filter(Boolean))]
                .sort()
                .map((mod) => ({ value: mod, label: mod })),
        ],
        [activity, t]
    );
    const filteredActivity = useMemo(() => {
        const q = activitySearch.trim().toLowerCase();
        return activity.filter((log) => {
            if (activityModule && log.module !== activityModule) return false;
            if (!q) return true;
            const hay =
                `${log.module || ''} ${log.action || ''} ${log.description || ''}`.toLowerCase();
            return hay.includes(q);
        });
    }, [activity, activitySearch, activityModule]);
    const activityPagination = useClientPagination(
        filteredActivity,
        5,
        `${filteredActivity.length}|${activitySearch}|${activityModule}`
    );

    const kpiCards = [];
    if (perms.can_access_pos) {
        kpiCards.push(
            {
                key: 'sales',
                icon: Banknote,
                tone: 'emerald',
                href: '/staff/shifts',
                label: t('staff.dash.kpi_sales'),
                value: formatCompactCurrency(kpis.today_sales),
                fullValue: formatCurrency(kpis.today_sales),
                subtitle: t('staff.dash.kpi_sales_sub', {
                    count: formatNumber(kpis.today_tx_count),
                }),
            },
            {
                key: 'shift',
                icon: Clock,
                tone: activeShift ? 'emerald' : 'amber',
                href: '/staff/pos',
                label: t('staff.dash.kpi_shift'),
                value: activeShift ? activeShift.shift_number : t('staff.dash.no_open_shift'),
                subtitle: activeShift
                    ? t('staff.dash.drawer_sub', {
                          amount: formatCurrency(activeShift.expected_cash),
                      })
                    : t('staff.dash.open_in_pos'),
            }
        );
    }
    if (perms.can_release_dept_requisitions) {
        kpiCards.push({
            key: 'pickups',
            icon: ClipboardList,
            tone: 'blue',
            href: '/staff/requisitions',
            label: t('staff.dash.kpi_pickups'),
            value: formatCompactNumber(kpis.ready_requisitions),
            fullValue: formatNumber(kpis.ready_requisitions),
            subtitle: t('staff.dash.kpi_pickups_sub'),
        });
    }
    if (perms.can_release_free_supplies) {
        kpiCards.push({
            key: 'kits',
            icon: Gift,
            tone: 'violet',
            href: '/staff/free-supplies',
            label: t('staff.dash.kpi_kits'),
            value: formatCompactNumber(kpis.claims_today),
            fullValue: formatNumber(kpis.claims_today),
            subtitle: t('staff.dash.kpi_kits_sub'),
        });
    }
    if (perms.can_stock_in) {
        kpiCards.push({
            key: 'low_stock',
            icon: AlertTriangle,
            tone: (kpis.low_stock_count ?? 0) > 0 ? 'amber' : 'emerald',
            href: '/staff/stock-in',
            label: t('staff.dash.kpi_low_stock'),
            value: formatCompactNumber(kpis.low_stock_count),
            fullValue: formatNumber(kpis.low_stock_count),
            subtitle: t('staff.dash.kpi_low_stock_sub'),
        });
    }

    const kpiGridClass =
        kpiCards.length === 1
            ? 'grid-cols-1'
            : kpiCards.length === 2
              ? 'grid-cols-1 sm:grid-cols-2'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

    const shortcuts = [];
    if (perms.can_access_pos) {
        shortcuts.push({
            icon: ShoppingCart,
            title: t('nav.staff.pos'),
            desc: activeShift
                ? t('staff.dash.mod_pos_open', { shift: activeShift.shift_number })
                : t('staff.dash.mod_pos_closed'),
            href: '/staff/pos',
            badge: activeShift ? t('staff.dash.badge_shift_open') : t('staff.dash.badge_ready'),
        });
    }
    if (perms.can_release_free_supplies) {
        shortcuts.push({
            icon: Gift,
            title: t('nav.staff.free_supplies'),
            desc: t('staff.dash.mod_kits_desc', { count: kpis.claims_today ?? 0 }),
            href: '/staff/free-supplies',
            badge: t('staff.dash.badge_enabled'),
        });
    }
    if (perms.can_release_dept_requisitions || perms.can_encode_dept_requisitions) {
        shortcuts.push({
            icon: ClipboardList,
            title: t('nav.staff.requisitions'),
            desc: t('staff.dash.mod_reqs_desc', { count: kpis.ready_requisitions ?? 0 }),
            href: '/staff/requisitions',
            badge: t('staff.dash.badge_enabled'),
        });
    }
    if (perms.can_stock_in) {
        shortcuts.push({
            icon: PackagePlus,
            title: t('staff.guide.stock_in'),
            desc: t('staff.dash.mod_stock_desc', { count: kpis.low_stock_count ?? 0 }),
            href: '/staff/stock-in',
            badge: t('staff.dash.badge_enabled'),
        });
    }

    return (
        <AppLayout title="Staff Operations Dashboard">
            {kpiCards.length > 0 && (
                <div className={`grid ${kpiGridClass} gap-4 mb-6`}>
                    {kpiCards.map(({ key, ...props }) => (
                        <KpiCard key={key} {...props} />
                    ))}
                </div>
            )}

            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={LayoutGrid}
                    title={t('staff.dash.modules_title')}
                    subtitle={t('staff.dash.modules_sub')}
                    tone="emerald"
                />
                <div className="ss-card-body">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {shortcuts.map((card) => {
                            const Icon = card.icon;
                            return (
                                <Link
                                    key={card.href}
                                    href={card.href}
                                    className="rounded-xl bg-[#f4faf5]/60 border border-emerald-100 hover:border-emerald-400 hover:bg-emerald-50/50 p-4 transition block"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="inline-flex items-center gap-2 font-bold text-sm text-slate-900 min-w-0">
                                            <Icon className="h-4 w-4 text-emerald-600 shrink-0" />
                                            <span className="truncate">{card.title}</span>
                                        </span>
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                                            {card.badge}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1.5">{card.desc}</p>
                                </Link>
                            );
                        })}
                        {shortcuts.length === 0 && (
                            <div className="col-span-full rounded-xl bg-slate-50/70 border border-slate-200/80">
                                <EmptyState
                                    icon={Lock}
                                    tone="amber"
                                    compact
                                    title={t('staff.dash.no_modules_title')}
                                    description={t('staff.dash.no_modules_desc')}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Activity}
                    title={t('staff.dash.activity_title')}
                    subtitle={t('staff.dash.activity_sub')}
                    tone="blue"
                    compact
                />
                <div className="ss-card-body">
                    {activity.length === 0 ? (
                        <EmptyState
                            icon={Activity}
                            tone="slate"
                            compact
                            title={t('staff.dash.activity_empty_title')}
                            description={t('staff.dash.activity_empty_desc')}
                        />
                    ) : (
                        <>
                            <div className="flex flex-col sm:flex-row gap-2 mb-3">
                                <div className="relative flex-1">
                                    <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        type="text"
                                        value={activitySearch}
                                        onChange={(e) => setActivitySearch(e.target.value)}
                                        placeholder={t('head.dash.activity_search_placeholder')}
                                        className="ss-input pl-8 py-1.5 text-xs"
                                    />
                                </div>
                                <PremiumSelect
                                    searchable
                                    clearable
                                    value={activityModule}
                                    onChange={setActivityModule}
                                    options={activityModuleOptions}
                                    placeholder={t('head.dash.activity_all_modules')}
                                    searchPlaceholder={t('admin.audit.module_search')}
                                    ariaLabel={t('admin.audit.module_filter')}
                                    className="sm:w-48 sm:shrink-0"
                                />
                            </div>
                            {filteredActivity.length === 0 ? (
                                <p className="py-6 text-center text-xs text-slate-500">
                                    {t('head.dash.activity_no_match')}
                                </p>
                            ) : (
                                <>
                                    <ul className="divide-y divide-slate-100 text-xs">
                                        {activityPagination.paginatedItems.map((log) => (
                                            <li
                                                key={log.id}
                                                className="py-2 flex flex-wrap justify-between gap-2"
                                            >
                                                <span className="min-w-0 flex-1 break-words">
                                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono text-[10px] mr-1.5">
                                                        {log.module}
                                                    </span>
                                                    <span className="text-slate-700">
                                                        {log.description}
                                                    </span>
                                                </span>
                                                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                                                    {formatShortDateTime(log.created_at)}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="mt-4 rounded-xl border border-emerald-100 dark:border-emerald-900/60 overflow-hidden">
                                        <ClientPagination
                                            pagination={activityPagination}
                                            perPageOptions={[5, 10, 25, 50]}
                                            itemLabel={t('staff.dash.activity_item_label')}
                                            compact
                                        />
                                    </div>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
