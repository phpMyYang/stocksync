import { router } from '@inertiajs/react';
import { ClipboardList, Eye, Gift, Package, ShoppingCart } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { formatCurrency } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

const TABS = [
    { id: 'inventory', labelKey: 'admin.insp.tab_inventory', icon: Package },
    { id: 'pos', labelKey: 'admin.insp.tab_pos', icon: ShoppingCart },
    { id: 'requisitions', labelKey: 'admin.insp.tab_requisitions', icon: ClipboardList },
    { id: 'free_supplies', labelKey: 'admin.insp.tab_free', icon: Gift },
];

export default function SupportInspectionIndex({ activeTab = 'inventory', records = null }) {
    const { t } = usePreferences();
    const rows = Array.isArray(records) ? records : records?.data || [];
    const rowOffset = getRowOffset(records);
    const activeTabMeta = TABS.find((tab) => tab.id === activeTab) || TABS[0];

    const switchTab = (tab) => {
        router.get('/admin/inspection', { tab }, { preserveState: true, replace: true });
    };

    const statusLabel = (st) => {
        const direct = t(`status.${st}`);
        if (direct !== `status.${st}`) return direct;
        const portal = t(`portal.status_${st}`);
        return portal !== `portal.status_${st}` ? portal : String(st).replaceAll('_', ' ');
    };

    return (
        <AppLayout title="Support / Read-Only Operational Inspection">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 mb-5 text-xs text-emerald-900">
                <strong>{t('admin.insp.readonly_prefix')}</strong> {t('admin.insp.readonly_body')}
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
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
                            title={t('admin.insp.empty_title')}
                            description={t('admin.insp.empty_desc')}
                        />
                    ) : activeTab === 'inventory' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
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
                                            <td className="py-2.5 px-3 uppercase">
                                                {String(item.product_type).replaceAll('_', ' ')}
                                            </td>
                                            <td className="py-2.5 pl-3 text-right font-mono">
                                                {item.stock_quantity} / {item.min_stock_level}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : activeTab === 'pos' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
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
                                            <td className="py-2.5 px-3 uppercase">
                                                {statusLabel(sale.status)}
                                            </td>
                                            <td className="py-2.5 pl-3 text-right ss-money font-semibold">
                                                {formatCurrency(sale.total_amount)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : activeTab === 'requisitions' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.req.col_ref')}</th>
                                        <th>{t('staff.req.col_dept')}</th>
                                        <th>{t('staff.req.col_requester')}</th>
                                        <th>{t('staff.req.col_status')}</th>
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
                                            <td className="py-2.5 pl-3 uppercase">
                                                {statusLabel(req.status)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.free.col_campaign')}</th>
                                        <th>{t('head.reports.sy_label')}</th>
                                        <th>{t('head.free.target_grade')}</th>
                                        <th className="text-right">{t('admin.insp.col_claims')}</th>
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
                                            <td className="py-2.5 pl-3 text-right font-mono">
                                                {c.claims_count ?? 0}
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
        </AppLayout>
    );
}
