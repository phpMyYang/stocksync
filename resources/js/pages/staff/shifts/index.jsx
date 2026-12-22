import { useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
} from '../../../lib/format';
import AppLayout from '../../../layouts/AppLayout';
import ReceiptModal from '../../../components/pos/ReceiptModal';
import { Banknote, Clock, Receipt, ShoppingBag, ShoppingCart } from 'lucide-react';
import { ServerPagination } from '../../../components/ui/Pagination';
import { CardHeader, KpiCard } from '../../../components/ui/Card';
import { getRowOffset } from '../../../components/ui/TableUtils';
import ActionButtons from '../../../components/ui/ActionButtons';

export default function StaffShiftsIndex({
    shifts = null,
    sales = null,
    summary = {},
    branding = {},
}) {
    const [selectedReceipt, setSelectedReceipt] = useState(null);
    const shiftRows = Array.isArray(shifts) ? shifts : shifts?.data || [];
    const saleRows = Array.isArray(sales) ? sales : sales?.data || [];
    const shiftOffset = getRowOffset(shifts);
    const saleOffset = getRowOffset(sales);

    return (
        <AppLayout title="My Shift & Transaction Log">
            <div className={selectedReceipt ? 'print:hidden' : ''}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <KpiCard
                        icon={Banknote}
                        tone="emerald"
                        label="My Completed Sales Today"
                        value={formatCompactCurrency(summary.today_sales)}
                        fullValue={formatCurrency(summary.today_sales)}
                        subtitle="Completed POS checkouts today"
                    />
                    <KpiCard
                        icon={ShoppingBag}
                        tone="blue"
                        label="Transactions Today"
                        value={formatCompactNumber(summary.today_count)}
                        fullValue={formatNumber(summary.today_count)}
                        subtitle="Receipts issued under your account"
                    />
                </div>

                <div className="ss-card mb-6 overflow-hidden">
                    <CardHeader
                        icon={Clock}
                        title="Shift History & Remittance Status"
                        subtitle="Opening float, declared cash, variance, and Head verification"
                        tone="emerald"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[720px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Shift #</th>
                                        <th>Opened / Closed</th>
                                        <th className="text-right">Expected</th>
                                        <th className="text-right">Declared</th>
                                        <th className="text-right">Variance</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shiftRows.map((sh, idx) => (
                                        <tr key={sh.id}>
                                            <td className="ss-td-num">{shiftOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {sh.shift_number}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-500">
                                                <div>
                                                    {String(sh.opened_at)
                                                        .replace('T', ' ')
                                                        .slice(0, 16)}
                                                </div>
                                                {sh.closed_at && (
                                                    <div className="text-[11px]">
                                                        →{' '}
                                                        {String(sh.closed_at)
                                                            .replace('T', ' ')
                                                            .slice(0, 16)}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money">
                                                {formatCurrency(sh.expected_cash)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money">
                                                {sh.declared_cash !== null
                                                    ? formatCurrency(sh.declared_cash)
                                                    : '-'}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money font-semibold">
                                                {sh.variance !== null
                                                    ? formatCurrency(sh.variance)
                                                    : '-'}
                                            </td>
                                            <td className="py-2.5 pl-3">
                                                <span
                                                    className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                        sh.status === 'verified'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : sh.status === 'closed'
                                                              ? 'bg-amber-100 text-amber-800'
                                                              : 'bg-blue-100 text-blue-800'
                                                    }`}
                                                >
                                                    {sh.status}
                                                </span>
                                                {sh.verifier && (
                                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                                        By {sh.verifier.name}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {shiftRows.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Clock}
                                                    tone="blue"
                                                    title="No POS shifts recorded yet"
                                                    description="Open your first cashier shift in the POS Counter to track cash floats and remittances."
                                                    action={{
                                                        label: 'Open POS Counter',
                                                        icon: ShoppingCart,
                                                        variant: 'secondary',
                                                        href: '/staff/pos',
                                                    }}
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination
                        paginator={shifts}
                        pageName="shifts_page"
                        perPageParam="shifts_per_page"
                        itemLabel="shifts"
                    />
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Receipt}
                        title="My POS Receipts"
                        subtitle="View or reprint customer receipts from your POS shifts"
                        tone="blue"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Receipt #</th>
                                        <th>Date</th>
                                        <th>Shift</th>
                                        <th>Status</th>
                                        <th className="text-right">Total</th>
                                        <th className="ss-sticky-action-th">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {saleRows.map((s, idx) => (
                                        <tr key={s.id}>
                                            <td className="ss-td-num">{saleOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {s.receipt_number}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-500">
                                                {String(s.created_at)
                                                    .replace('T', ' ')
                                                    .slice(0, 19)}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono text-slate-600">
                                                {s.shift?.shift_number || '-'}
                                            </td>
                                            <td className="py-2.5 px-3 uppercase font-semibold">
                                                {s.status}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money font-bold">
                                                {formatCurrency(s.total_amount)}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'receipt',
                                                            label: 'View / Print Receipt',
                                                            icon: Receipt,
                                                            tone: 'default',
                                                            onClick: () => setSelectedReceipt(s),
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
                                                    title="No POS receipts issued yet"
                                                    description="Receipts from your completed sales will be listed here so you can view or reprint them anytime."
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination
                        paginator={sales}
                        pageName="sales_page"
                        perPageParam="sales_per_page"
                        itemLabel="receipts"
                    />
                </div>
            </div>

            <ReceiptModal
                sale={selectedReceipt}
                branding={branding}
                onClose={() => setSelectedReceipt(null)}
            />
        </AppLayout>
    );
}
