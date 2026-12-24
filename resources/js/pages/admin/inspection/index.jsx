import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    ClipboardList,
    Eye,
    Filter,
    Gift,
    Package,
    RotateCcw,
    Search,
    ShoppingCart,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import InspectionDetailModal from '../../../components/admin/InspectionDetailModal';
import { formatCurrency } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

const TABS = [
    { id: 'inventory', labelKey: 'admin.insp.tab_inventory', icon: Package },
    { id: 'pos', labelKey: 'admin.insp.tab_pos', icon: ShoppingCart },
    { id: 'requisitions', labelKey: 'admin.insp.tab_requisitions', icon: ClipboardList },
    { id: 'free_supplies', labelKey: 'admin.insp.tab_free', icon: Gift },
];

export default function SupportInspectionIndex({
    activeTab = 'inventory',
    records = null,
    filters = {},
}) {
    const { t } = usePreferences();
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [selectedRecord, setSelectedRecord] = useState(null);
    const firstRender = useRef(true);

    const rows = Array.isArray(records) ? records : records?.data || [];
    const rowOffset = getRowOffset(records);
    const activeTabMeta = TABS.find((tab) => tab.id === activeTab) || TABS[0];

    const statusOptions = useMemo(() => {
        const all = [{ value: '', label: t('admin.insp.all_statuses') }];
        if (activeTab === 'inventory') {
            return [
                ...all,
                { value: 'active', label: t('head.cat.active') },
                { value: 'inactive', label: t('head.cat.inactive') },
                { value: 'low_stock', label: t('admin.insp.status_low_stock') },
                { value: 'out_of_stock', label: t('admin.insp.status_out_of_stock') },
            ];
        }
        if (activeTab === 'pos') {
            return [
                ...all,
                { value: 'completed', label: t('status.completed') },
                { value: 'voided', label: t('status.voided') },
            ];
        }
        if (activeTab === 'requisitions') {
            return [
                ...all,
                { value: 'pending', label: t('status.pending') },
                { value: 'approved', label: t('status.approved') },
                { value: 'partially_approved', label: t('status.partially_approved') },
                { value: 'ready_for_pickup', label: t('status.ready_for_pickup') },
                { value: 'released', label: t('status.released') },
                { value: 'rejected', label: t('status.rejected') },
            ];
        }
        return [
            ...all,
            { value: 'active', label: t('head.cat.active') },
            { value: 'inactive', label: t('head.cat.inactive') },
        ];
    }, [activeTab, t]);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                '/admin/inspection',
                {
                    tab: activeTab,
                    search: search || undefined,
                    status: status || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search, status, activeTab]);

    const switchTab = (tab) => {
        setSearch('');
        setStatus('');
        setSelectedRecord(null);
        router.get('/admin/inspection', { tab }, { preserveState: true, replace: true });
    };

    const statusLabel = (st) => {
        const direct = t(`status.${st}`);
        if (direct !== `status.${st}`) return direct;
        const portal = t(`portal.status_${st}`);
        return portal !== `portal.status_${st}` ? portal : String(st).replaceAll('_', ' ');
    };

    const hasFilters = Boolean(search || status);

    return (
        <AppLayout title="Support / Read-Only Operational Inspection">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 mb-5 text-xs text-emerald-900">
                <strong>{t('admin.insp.readonly_prefix')}</strong> {t('admin.insp.readonly_body')}
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => switchTab(tab.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                                activeTab === tab.id
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-emerald-100 text-slate-700 hover:bg-emerald-50'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            {t(tab.labelKey)}
                        </button>
                    );
                })}
            </div>

            <div className="ss-card p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>{t('admin.insp.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('admin.insp.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Filter}>{t('admin.insp.status_filter')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            clearable
                            value={status}
                            onChange={setStatus}
                            options={statusOptions}
                            placeholder={t('admin.insp.all_statuses')}
                        />
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={activeTabMeta.icon}
                    title={t(activeTabMeta.labelKey)}
                    subtitle={t('admin.insp.table_sub')}
                    tone="slate"
                />
                <div className="ss-card-body">
                    {rows.length === 0 ? (
                        <EmptyState
                            icon={Eye}
                            tone="slate"
                            title={
                                hasFilters
                                    ? t('admin.insp.empty_filter_title')
                                    : t('admin.insp.empty_title')
                            }
                            description={
                                hasFilters
                                    ? t('admin.insp.empty_filter_desc')
                                    : t('admin.insp.empty_desc')
                            }
                            action={
                                hasFilters
                                    ? {
                                          label: t('head.prod.reset_filters'),
                                          icon: RotateCcw,
                                          variant: 'outline',
                                          onClick: () => {
                                              setSearch('');
                                              setStatus('');
                                          },
                                      }
                                    : null
                            }
                        />
                    ) : activeTab === 'inventory' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[740px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.stock.col_sku')}</th>
                                        <th>{t('head.prod.col_product')}</th>
                                        <th>{t('staff.stock.col_category')}</th>
                                        <th>{t('head.prod.col_type')}</th>
                                        <th className="text-right">
                                            {t('admin.insp.col_stock_min')}
                                        </th>
                                        <th className="ss-sticky-action-th">
                                            {t('pos.sales.col_actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item, idx) => (
                                        <tr key={item.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono">{item.sku}</td>
                                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                                                {item.name}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {item.category?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3 uppercase ss-td-nowrap">
                                                {String(item.product_type).replaceAll('_', ' ')}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-mono">
                                                {item.stock_quantity} / {item.min_stock_level}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'view',
                                                            label: t('admin.insp.view_details'),
                                                            icon: Eye,
                                                            tone: 'default',
                                                            onClick: () => setSelectedRecord(item),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : activeTab === 'pos' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[740px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.shifts.col_receipt')}</th>
                                        <th>{t('staff.shifts.col_shift_short')}</th>
                                        <th>{t('admin.insp.col_cashier')}</th>
                                        <th>{t('staff.shifts.col_status')}</th>
                                        <th className="text-right">
                                            {t('staff.shifts.col_total')}
                                        </th>
                                        <th className="ss-sticky-action-th">
                                            {t('pos.sales.col_actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((sale, idx) => (
                                        <tr key={sale.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono">
                                                {sale.receipt_number}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono">
                                                {sale.shift?.shift_number || '-'}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {sale.cashier?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3 uppercase ss-td-nowrap">
                                                {statusLabel(sale.status)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money font-semibold">
                                                {formatCurrency(sale.total_amount)}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'view',
                                                            label: t('admin.insp.view_details'),
                                                            icon: Eye,
                                                            tone: 'default',
                                                            onClick: () => setSelectedRecord(sale),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : activeTab === 'requisitions' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[740px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.req.col_ref')}</th>
                                        <th>{t('staff.req.col_dept')}</th>
                                        <th>{t('staff.req.col_requester')}</th>
                                        <th>{t('staff.req.col_status')}</th>
                                        <th className="ss-sticky-action-th">
                                            {t('pos.sales.col_actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((req, idx) => (
                                        <tr key={req.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono">
                                                {req.reference_number}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {req.department?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3">{req.requester_name}</td>
                                            <td className="py-2.5 px-3 uppercase ss-td-nowrap">
                                                {statusLabel(req.status)}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'view',
                                                            label: t('admin.insp.view_details'),
                                                            icon: Eye,
                                                            tone: 'default',
                                                            onClick: () => setSelectedRecord(req),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[740px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.free.col_campaign')}</th>
                                        <th>{t('head.reports.sy_label')}</th>
                                        <th>{t('head.free.target_grade')}</th>
                                        <th className="text-right">{t('admin.insp.col_claims')}</th>
                                        <th className="ss-sticky-action-th">
                                            {t('pos.sales.col_actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((c, idx) => (
                                        <tr key={c.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-semibold text-slate-900">
                                                {c.name}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {c.school_year?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {c.target_grade_level || t('head.free.all_grades')}
                                            </td>
                                            <td className="py-2.5 px-3 text-right font-mono">
                                                {c.claims_count ?? 0}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'view',
                                                            label: t('admin.insp.view_details'),
                                                            icon: Eye,
                                                            tone: 'default',
                                                            onClick: () => setSelectedRecord(c),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                <ServerPagination paginator={records} itemLabel={t('admin.insp.item_label')} />
            </div>

            <InspectionDetailModal
                tab={activeTab}
                record={selectedRecord}
                onClose={() => setSelectedRecord(null)}
            />
        </AppLayout>
    );
}
