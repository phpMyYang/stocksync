import { Eye, Receipt, RotateCcw } from 'lucide-react';
import ActionButtons from '../ui/ActionButtons';
import EmptyState from '../ui/EmptyState';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function HeadPosSalesTable({
    saleRows = [],
    saleOffset = 0,
    statusLabel,
    onViewReceipt,
    hasFilters = false,
    onResetFilters,
}) {
    const { t } = usePreferences();

    return (
        <div className="ss-table-wrap">
            <table className="ss-table min-w-[780px]">
                <thead>
                    <tr>
                        <th className="ss-th-num">#</th>
                        <th>{t('staff.shifts.col_receipt')}</th>
                        <th>{t('staff.shifts.col_date')}</th>
                        <th>{t('head.pos.col_cashier_shift')}</th>
                        <th>{t('staff.shifts.col_status')}</th>
                        <th className="text-right">{t('staff.shifts.col_total')}</th>
                        <th className="ss-sticky-action-th">{t('pos.sales.col_actions')}</th>
                    </tr>
                </thead>
                <tbody>
                    {saleRows.map((sale, idx) => (
                        <tr key={sale.id}>
                            <td className="ss-td-num">{saleOffset + idx + 1}</td>
                            <td className="py-2.5 pr-3">
                                <div className="font-mono font-semibold text-slate-900">
                                    {sale.receipt_number}
                                </div>
                                {sale.customer_name && (
                                    <div className="text-[11px] text-slate-400">
                                        {sale.customer_name}
                                    </div>
                                )}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 ss-td-nowrap">
                                {formatDateTime(sale.created_at)}
                            </td>
                            <td className="py-2.5 px-3">
                                <div>{sale.cashier?.name}</div>
                                <div className="font-mono text-[11px] text-slate-400">
                                    {sale.shift?.shift_number}
                                </div>
                            </td>
                            <td className="py-2.5 px-3 uppercase font-semibold ss-td-nowrap">
                                <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] ${
                                        sale.status === 'voided'
                                            ? 'bg-rose-100 text-rose-700'
                                            : 'bg-emerald-100 text-emerald-800'
                                    }`}
                                >
                                    {statusLabel(sale.status)}
                                </span>
                            </td>
                            <td className="py-2.5 px-3 text-right ss-money font-bold">
                                {formatCurrency(sale.total_amount)}
                            </td>
                            <td className="py-2.5 ss-sticky-action-td">
                                <ActionButtons
                                    actions={[
                                        {
                                            key: 'receipt',
                                            label: t('head.pos.view_receipt'),
                                            icon: Eye,
                                            tone: 'default',
                                            onClick: () => onViewReceipt(sale),
                                        },
                                    ]}
                                />
                            </td>
                        </tr>
                    ))}
                    {saleRows.length === 0 && (
                        <tr>
                            <td colSpan={7} className="ss-td-empty">
                                <EmptyState
                                    icon={Receipt}
                                    tone="slate"
                                    title={t('head.pos.empty_sales_title')}
                                    description={t('head.pos.empty_sales_desc')}
                                    action={
                                        hasFilters
                                            ? {
                                                  label: t('head.prod.reset_filters'),
                                                  icon: RotateCcw,
                                                  variant: 'outline',
                                                  onClick: onResetFilters,
                                              }
                                            : null
                                    }
                                />
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
