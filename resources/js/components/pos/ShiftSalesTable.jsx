import { Ban, Receipt } from 'lucide-react';
import { ServerPagination } from '../ui/Pagination';
import ActionButtons from '../ui/ActionButtons';

export default function ShiftSalesTable({ shiftSales = null, onSelectReceipt, onSelectVoid }) {
    const rows = Array.isArray(shiftSales) ? shiftSales : shiftSales?.data || [];

    return (
        <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
            <div className="p-5 overflow-x-auto">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                    Current Shift Transactions
                </h2>
                <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                    <thead>
                        <tr className="border-b border-slate-200 uppercase text-slate-500">
                            <th className="py-2 pr-3">Receipt #</th>
                            <th className="py-2 px-3">Time</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3 text-right">Total</th>
                            <th className="py-2 pl-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((s) => {
                            const hasPendingVoid = (s.void_requests || []).some(
                                (r) => r.status === 'pending'
                            );
                            return (
                                <tr key={s.id} className="border-t border-slate-100">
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
                                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                                        ₱{Number(s.total_amount).toFixed(2)}
                                    </td>
                                    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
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
                                                        s.status === 'completed' && !hasPendingVoid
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
                                <td colSpan={5} className="py-6 text-center text-sm text-slate-500">
                                    No sales recorded in this shift yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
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
