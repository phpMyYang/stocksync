import { Ban, Receipt } from 'lucide-react';
import { ServerPagination } from '../ui/Pagination';
import { getRowOffset } from '../ui/TableUtils';
import ActionButtons from '../ui/ActionButtons';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { formatCurrency, formatTime } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ShiftSalesTable({ shiftSales = null, onSelectReceipt, onSelectVoid }) {
    const { t } = usePreferences();
    const rows = Array.isArray(shiftSales) ? shiftSales : shiftSales?.data || [];
    const rowOffset = getRowOffset(shiftSales);

    const statusLabel = (st) => {
        const key = `status.${st}`;
        const translated = t(key);
        return translated === key ? st : translated;
    };

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={Receipt}
                title={t('pos.sales.title')}
                subtitle={t('pos.sales.sub')}
                tone="emerald"
            />
            <div className="ss-card-body">
                <div className="ss-table-wrap">
                    <table className="ss-table min-w-[680px]">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>{t('staff.shifts.col_receipt')}</th>
                                <th>{t('pos.sales.col_time')}</th>
                                <th>{t('staff.shifts.col_status')}</th>
                                <th className="text-right">{t('staff.shifts.col_total')}</th>
                                <th className="ss-sticky-action-th">
                                    {t('pos.sales.col_actions')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((s, idx) => {
                                const hasPendingVoid = (s.void_requests || []).some(
                                    (r) => r.status === 'pending'
                                );
                                return (
                                    <tr key={s.id}>
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                            {s.receipt_number}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-500 ss-td-nowrap">
                                            {formatTime(s.created_at, { seconds: true })}
                                        </td>
                                        <td className="py-2.5 px-3 ss-td-nowrap">
                                            <span
                                                className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                    s.status === 'voided'
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : hasPendingVoid
                                                          ? 'bg-amber-100 text-amber-800'
                                                          : 'bg-emerald-100 text-emerald-800'
                                                }`}
                                            >
                                                {hasPendingVoid && s.status !== 'voided'
                                                    ? t('pos.sales.void_pending')
                                                    : statusLabel(s.status)}
                                            </span>
                                        </td>
                                        <td className="py-2.5 px-3 text-right ss-money font-bold">
                                            {formatCurrency(s.total_amount)}
                                        </td>
                                        <td className="py-2.5 ss-sticky-action-td">
                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'receipt',
                                                        label: t('pos.sales.view_receipt'),
                                                        icon: Receipt,
                                                        tone: 'default',
                                                        onClick: () => onSelectReceipt(s),
                                                    },
                                                    {
                                                        key: 'void',
                                                        label: t('pos.sales.void_sale'),
                                                        icon: Ban,
                                                        tone: 'rose',
                                                        hidden: !(
                                                            s.status === 'completed' &&
                                                            !hasPendingVoid
                                                        ),
                                                        onClick: () => onSelectVoid(s),
                                                    },
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                );
                            })}
                            {rows.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="ss-td-empty">
                                        <EmptyState
                                            icon={Receipt}
                                            tone="slate"
                                            compact
                                            title={t('pos.sales.empty_title')}
                                            description={t('pos.sales.empty_desc')}
                                        />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <ServerPagination
                paginator={shiftSales}
                pageName="sales_page"
                perPageParam="sales_per_page"
                itemLabel={t('pos.sales.item_tx')}
            />
        </div>
    );
}
