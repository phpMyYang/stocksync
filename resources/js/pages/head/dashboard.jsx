import { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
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
    Gift,
    ListChecks,
    ArrowRight,
    Plus,
    Search,
    ShoppingBag,
    Users,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import SalesTrendChart from '../../components/analytics/SalesTrendChart';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import { ClientPagination } from '../../components/ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import EmptyState from '../../components/ui/EmptyState';
import PremiumSelect from '../../components/ui/PremiumSelect';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
    formatShortDateTime,
    formatTime,
} from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function HeadDashboard({ analytics = {} }) {
    const { t } = usePreferences();
    const kpis = analytics.kpis || {};
    const lowStock = analytics.low_stock_items || [];
    const topSelling = analytics.top_selling || [];
    const topRequested = analytics.top_requested || [];
    const campaigns = analytics.campaigns || [];
    const openShifts = analytics.open_shifts || [];
    const staffActivity = analytics.staff_activity || [];
    const [activitySearch, setActivitySearch] = useState('');
    const [activityModule, setActivityModule] = useState('');
    const activityModuleOptions = useMemo(
        () => [
            { value: '', label: t('head.dash.activity_all_modules') },
            ...[...new Set(staffActivity.map((log) => log.module).filter(Boolean))]
                .sort()
                .map((mod) => ({ value: mod, label: mod })),
        ],
        [staffActivity, t]
    );
    const filteredActivity = useMemo(() => {
        const q = activitySearch.trim().toLowerCase();
        return staffActivity.filter((log) => {
            if (activityModule && log.module !== activityModule) return false;
            if (!q) return true;
            const hay =
                `${log.user?.name || ''} ${log.module || ''} ${log.action || ''} ${log.description || ''}`.toLowerCase();
            return hay.includes(q);
        });
    }, [staffActivity, activitySearch, activityModule]);
    const activityPagination = useClientPagination(
        filteredActivity,
        5,
        `${filteredActivity.length}|${activitySearch}|${activityModule}`
    );

    return (
        <AppLayout title="Head Executive Dashboard">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200/70">
                    <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                    {t('head.dash.active_term', {
                        term: analytics.active_school_year || t('head.dash.not_set'),
                    })}
                </span>
                <div className="flex flex-wrap gap-2">
                    <Link
                        href="/head/reports"
                        className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <BarChart3 className="h-3.5 w-3.5" />
                        {t('head.dash.open_reports')}
                    </Link>
                    <Link
                        href="/head/staff"
                        className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <Users className="h-3.5 w-3.5" />
                        {t('head.dash.staff_matrix')}
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KpiCard
                    icon={Banknote}
                    tone="emerald"
                    label={t('head.dash.kpi_sales')}
                    value={formatCompactCurrency(kpis.today_sales)}
                    fullValue={formatCurrency(kpis.today_sales)}
                    subtitle={t('head.dash.kpi_mtd', {
                        amount: formatCompactCurrency(kpis.month_sales),
                    })}
                    fullSubtitle={t('head.dash.kpi_mtd', {
                        amount: formatCurrency(kpis.month_sales),
                    })}
                />

                <KpiCard
                    icon={Boxes}
                    tone="slate"
                    label={t('head.dash.kpi_valuation')}
                    value={formatCompactCurrency(kpis.inventory_valuation)}
                    fullValue={formatCurrency(kpis.inventory_valuation)}
                    subtitle={t('head.dash.kpi_valuation_sub')}
                />

                <KpiCard
                    icon={AlertTriangle}
                    tone="amber"
                    label={t('head.dash.kpi_low_stock')}
                    value={formatCompactNumber(kpis.low_stock_count)}
                    fullValue={formatNumber(kpis.low_stock_count)}
                    href="/head/inventory/products?stock_state=low"
                    subtitle={t('head.dash.kpi_low_stock_sub')}
                />

                <KpiCard icon={ListChecks} tone="blue" label={t('head.dash.kpi_queue')}>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                        <Link
                            href="/head/requisitions?status=pending"
                            className="text-slate-700 hover:text-emerald-700 truncate"
                        >
                            {t('head.dash.q_reqs')}{' '}
                            <strong className="font-mono">{kpis.pending_requisitions ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/inventory/adjustments?status=pending"
                            className="text-slate-700 hover:text-emerald-700 truncate"
                        >
                            {t('head.dash.q_adj')}{' '}
                            <strong className="font-mono">{kpis.pending_adjustments ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/pos?tab=voids"
                            className="text-slate-700 hover:text-emerald-700 truncate"
                        >
                            {t('head.dash.q_voids')}{' '}
                            <strong className="font-mono">{kpis.pending_voids ?? 0}</strong>
                        </Link>
                        <Link
                            href="/head/pos?tab=shifts"
                            className="text-slate-700 hover:text-emerald-700 truncate"
                        >
                            {t('head.dash.q_shifts')}{' '}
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
                        title={t('head.dash.free_title')}
                        subtitle={t('head.dash.free_sub')}
                        tone="emerald"
                        compact
                    />
                    <div className="ss-card-body space-y-3.5">
                        {campaigns.map((c) => (
                            <div key={c.id}>
                                <div className="flex justify-between text-xs mb-1 gap-2">
                                    <span className="font-semibold text-slate-800 truncate">
                                        {c.name}
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700 shrink-0">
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
                                    {t('head.dash.free_stats', {
                                        claimed: c.claimed,
                                        partial: c.partial,
                                        eligible: c.total_eligible,
                                    })}
                                </p>
                            </div>
                        ))}
                        {campaigns.length === 0 && (
                            <EmptyState
                                icon={Gift}
                                tone="emerald"
                                compact
                                title={t('head.dash.free_empty_title')}
                                description={t('head.dash.free_empty_desc')}
                                action={{
                                    label: t('head.dash.create_campaign'),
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
                        title={t('head.dash.top_selling_title')}
                        subtitle={t('head.dash.top_selling_sub')}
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
                                        {t('head.dash.sold_count', { count: item.total_qty })}
                                    </span>
                                </li>
                            ))}
                            {topSelling.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={ShoppingBag}
                                        tone="slate"
                                        compact
                                        title={t('head.dash.top_selling_empty_title')}
                                        description={t('head.dash.top_selling_empty_desc')}
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ClipboardList}
                        title={t('head.dash.top_req_title')}
                        subtitle={t('head.dash.top_req_sub')}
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
                                        {t('head.dash.req_rel_count', {
                                            req: item.total_req,
                                            rel: item.total_rel,
                                        })}
                                    </span>
                                </li>
                            ))}
                            {topRequested.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={ClipboardList}
                                        tone="slate"
                                        compact
                                        title={t('head.dash.top_req_empty_title')}
                                        description={t('head.dash.top_req_empty_desc')}
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={AlertTriangle}
                        title={t('head.dash.watchlist_title')}
                        subtitle={t('head.dash.watchlist_sub')}
                        tone="amber"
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
                                        title={t('head.dash.watchlist_empty_title')}
                                        description={t('head.dash.watchlist_empty_desc')}
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="ss-card overflow-hidden h-fit">
                    <CardHeader
                        icon={Clock}
                        title={t('head.dash.shifts_title', { count: openShifts.length })}
                        tone="blue"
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
                                        {t('head.dash.shift_opened', {
                                            shift: sh.shift_number,
                                            time: formatTime(sh.opened_at),
                                        })}
                                    </div>
                                </li>
                            ))}
                            {openShifts.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={Clock}
                                        tone="slate"
                                        compact
                                        title={t('head.dash.shifts_empty_title')}
                                        description={t('head.dash.shifts_empty_desc')}
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>

                <div className="lg:col-span-2 ss-card overflow-hidden">
                    <CardHeader
                        icon={Activity}
                        title={t('head.dash.activity_title')}
                        subtitle={t('head.dash.activity_sub')}
                        tone="emerald"
                        compact
                        action={
                            <Link
                                href="/head/activity-logs"
                                className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                            >
                                <span>{t('head.dash.activity_view_all')}</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        }
                    />
                    <div className="ss-card-body">
                        {staffActivity.length === 0 ? (
                            <EmptyState
                                icon={Activity}
                                tone="slate"
                                compact
                                title={t('head.dash.activity_empty_title')}
                                description={t('head.dash.activity_empty_desc')}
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
                                                        <strong className="text-slate-900">
                                                            {log.user?.name}
                                                        </strong>{' '}
                                                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono text-[10px]">
                                                            {log.module}
                                                        </span>{' '}
                                                        <span className="text-slate-600">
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
                                                itemLabel={t('head.dash.activity_item_label')}
                                                compact
                                            />
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
