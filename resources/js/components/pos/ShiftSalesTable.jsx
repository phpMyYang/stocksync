import { Ban, Receipt } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import { formatCurrency } from '../../lib/format';
import { ServerPagination } from '../ui/Pagination';
import { CardHeader } from '../ui/Card';
import { getRowOffset } from '../ui/TableUtils';
import ActionButtons from '../ui/ActionButtons';

export default function ShiftSalesTable({ shiftSales = null, onSelectReceipt, onSelectVoid }) {
    const rows = Array.isArray(shiftSales) ? shiftSales : shiftSales?.data || [];
    const rowOffset = getRowOffset(shiftSales);

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={Receipt}
                title="Current Shift Transactions"
                subtitle="Live receipts recorded under your active POS shift"
                tone="emerald"
            />
            <div className="ss-card-body">
                <div className="ss-table-wrap">
                    <table className="ss-table min-w-[680px]">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>Receipt #</th>
                                <th>Time</th>
                                <th>Status</th>
                                <th className="text-right">Total</th>
                                <th className="ss-sticky-action-th">Actions</th>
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
                                        <td className="py-2.5 px-3 text-slate-500">
                                            {String(s.created_at).slice(11, 19)}
                                        </td>
                                        <td className="py-2.5 px-3">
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
                                                    ? 'Void Pending'
                                                    : s.status}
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
                                                        label: 'View Receipt',
                                                        icon: Receipt,
                                                        tone: 'default',
                                                        onClick: () => onSelectReceipt(s),
                                                    },
                                                    {
                                                        key: 'void',
                                                        label: 'Void Sale',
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
                                            title="No sales recorded in this shift yet"
                                            description="Completed checkouts in your active shift will appear here for receipt reprinting or void requests."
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
                itemLabel="transactions"
            />
        </div>
    );
}
