import { useEffect, useMemo, useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import {
    AlertTriangle,
    ArrowUpRight,
    Ban,
    Bell,
    BellOff,
    Check,
    CheckCheck,
    ClipboardList,
    Clock,
    FileSpreadsheet,
    Filter,
    Gift,
    Mail,
    MailOpen,
    Package,
    RotateCcw,
    Search,
    ShieldAlert,
    SlidersHorizontal,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { ServerPagination } from '../../components/ui/Pagination';
import FieldLabel from '../../components/ui/FieldLabel';
import PremiumSelect from '../../components/ui/PremiumSelect';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import EmptyState from '../../components/ui/EmptyState';
import { formatCompactNumber, formatNumber } from '../../lib/format';
import { canStaffAccessHref } from '../../lib/staffRouteAccess';
import { usePreferences } from '../../contexts/PreferencesContext';

const ICON_MAP = {
    requisition: ClipboardList,
    void: Ban,
    shift: Clock,
    adjustment: SlidersHorizontal,
    stock: Package,
    gift: Gift,
    shield: ShieldAlert,
    alert: AlertTriangle,
    audit: FileSpreadsheet,
    bell: Bell,
};

const TONE_CLASSES = {
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
    blue: 'bg-blue-100 text-blue-700',
    violet: 'bg-violet-50 text-violet-700',
};

export default function NotificationsIndex({
    notifications = null,
    stats = {},
    categories = [],
    filters = {},
}) {
    const { auth } = usePage().props;
    const userRole = auth?.user?.role;
    const userPerms = auth?.permissions || {};
    const { t } = usePreferences();
    const [status, setStatus] = useState(filters.status || 'all');
    const [category, setCategory] = useState(filters.category || '');
    const [search, setSearch] = useState(filters.search || '');
    const firstRender = useRef(true);

    const categoryLabel = (cat) => {
        const key = `notif.cat.${cat}`;
        const translated = t(key);
        return translated === key ? cat : translated;
    };

    const categoryOptions = useMemo(
        () => [
            { value: '', label: t('notif.page.all_categories') },
            ...categories.map((cat) => ({ value: cat, label: categoryLabel(cat) })),
        ],
        [categories, t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                '/notifications',
                {
                    status: status !== 'all' ? status : undefined,
                    category: category || undefined,
                    search: search || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 280);
        return () => clearTimeout(timer);
    }, [status, category, search]);

    const rows = Array.isArray(notifications) ? notifications : notifications?.data || [];
    const hasFilters = Boolean(status !== 'all' || category || search);

    const markRead = (item) => {
        router.post(`/api/notifications/${item.id}/read`, {}, { preserveScroll: true });
    };

    const markUnread = (item) => {
        router.post(`/api/notifications/${item.id}/unread`, {}, { preserveScroll: true });
    };

    const markAllRead = () => {
        router.post('/api/notifications/read-all', {}, { preserveScroll: true });
    };

    const navigateToNotification = (href) => {
        if (!href) return;
        if (!canStaffAccessHref(userRole, userPerms, href)) {
            sileo.warning({
                title: t('notif.staff.module_locked_title'),
                description: t('notif.staff.module_locked_desc'),
            });
            return;
        }
        router.visit(href);
    };

    const openNotification = (item) => {
        if (!item.is_read) {
            router.post(
                `/api/notifications/${item.id}/read`,
                {},
                {
                    preserveScroll: true,
                    onSuccess: () => navigateToNotification(item.href),
                }
            );
            return;
        }
        navigateToNotification(item.href);
    };

    return (
        <AppLayout title="Notifications Center">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <KpiCard
                    icon={Bell}
                    tone="blue"
                    label={t('notif.page.kpi_total')}
                    value={formatCompactNumber(stats.total)}
                    fullValue={formatNumber(stats.total)}
                    subtitle={t('notif.page.kpi_total_sub')}
                />
                <KpiCard
                    icon={Mail}
                    tone="amber"
                    label={t('notif.page.kpi_unread')}
                    value={formatCompactNumber(stats.unread)}
                    fullValue={formatNumber(stats.unread)}
                    subtitle={t('notif.page.kpi_unread_sub')}
                />
                <KpiCard
                    icon={MailOpen}
                    tone="emerald"
                    label={t('notif.page.kpi_read')}
                    value={formatCompactNumber(stats.read)}
                    fullValue={formatNumber(stats.read)}
                    subtitle={t('notif.page.kpi_read_sub')}
                />
            </div>

            <div className="ss-card p-4 mb-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'all', label: t('notif.tab_all', { count: stats.total ?? 0 }) },
                            {
                                id: 'unread',
                                label: t('notif.tab_unread', { count: stats.unread ?? 0 }),
                            },
                            { id: 'read', label: t('notif.tab_read', { count: stats.read ?? 0 }) },
                        ].map((tabItem) => (
                            <button
                                key={tabItem.id}
                                type="button"
                                onClick={() => setStatus(tabItem.id)}
                                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                                    status === tabItem.id
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                            >
                                {tabItem.label}
                            </button>
                        ))}
                    </div>

                    {Number(stats.unread || 0) > 0 && (
                        <button
                            type="button"
                            onClick={markAllRead}
                            className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                        >
                            <CheckCheck className="h-3.5 w-3.5" />
                            {t('notif.mark_all_read')}
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>{t('notif.page.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('notif.page.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Filter}>{t('notif.page.cat_label')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            clearable
                            value={category}
                            onChange={setCategory}
                            options={categoryOptions}
                            placeholder={t('notif.page.all_categories')}
                        />
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Bell}
                    title={t('notif.page.list_title')}
                    subtitle={t('notif.page.list_sub')}
                    tone="emerald"
                />
                <div className="divide-y divide-slate-100">
                    {rows.map((item) => {
                        const Icon = ICON_MAP[item.icon] || Bell;
                        const iconStyle = TONE_CLASSES[item.tone] || TONE_CLASSES.emerald;
                        return (
                            <div
                                key={item.id}
                                className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                                    item.is_read ? 'bg-white' : 'bg-emerald-50/40'
                                }`}
                            >
                                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                                    <span
                                        className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                                    >
                                        <Icon className="h-4.5 w-4.5" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-sm font-bold text-slate-900">
                                                {t(item.title_key, item.title_params || {})}
                                            </p>
                                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                                {categoryLabel(item.category)}
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                    item.is_read
                                                        ? 'bg-slate-100 text-slate-500'
                                                        : 'bg-emerald-100 text-emerald-800'
                                                }`}
                                            >
                                                {item.is_read
                                                    ? t('notif.badge_read')
                                                    : t('notif.badge_unread')}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600 mt-1">
                                            {t(item.body_key, item.body_params || {})}
                                        </p>
                                        <p className="text-[11px] font-mono text-slate-400 mt-1">
                                            {String(item.timestamp || '')
                                                .replace('T', ' ')
                                                .slice(0, 19)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    {item.is_read ? (
                                        <button
                                            type="button"
                                            onClick={() => markUnread(item)}
                                            className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                        >
                                            <Mail className="h-3.5 w-3.5" />
                                            {t('notif.mark_unread')}
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => markRead(item)}
                                            className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                                        >
                                            <Check className="h-3.5 w-3.5" />
                                            {t('notif.mark_read')}
                                        </button>
                                    )}
                                    {item.href && (
                                        <button
                                            type="button"
                                            onClick={() => openNotification(item)}
                                            className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                                        >
                                            {t('notif.open_link')}
                                            <ArrowUpRight className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {rows.length === 0 && (
                        <div className="p-6">
                            <EmptyState
                                icon={BellOff}
                                tone="emerald"
                                title={
                                    hasFilters
                                        ? t('notif.empty_filter_title')
                                        : t('notif.empty_all_title')
                                }
                                description={
                                    hasFilters
                                        ? t('notif.empty_filter_desc')
                                        : t('notif.empty_all_desc')
                                }
                                action={
                                    hasFilters
                                        ? {
                                              label: t('head.prod.reset_filters'),
                                              icon: RotateCcw,
                                              variant: 'outline',
                                              onClick: () => {
                                                  setStatus('all');
                                                  setCategory('');
                                                  setSearch('');
                                              },
                                          }
                                        : null
                                }
                            />
                        </div>
                    )}
                </div>

                <ServerPagination
                    paginator={notifications}
                    itemLabel={t('notif.page.item_label')}
                />
            </div>
        </AppLayout>
    );
}
