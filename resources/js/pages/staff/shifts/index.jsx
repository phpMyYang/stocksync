import { useState } from 'react';
import { Link } from '@inertiajs/react';
import AppLayout from '../../../layouts/AppLayout';
import ReceiptModal from '../../../components/pos/ReceiptModal';

export default function StaffShiftsIndex({ shifts = [], sales, summary = {}, branding = {} }) {
    const [selectedReceipt, setSelectedReceipt] = useState(null);
    const saleRows = sales?.data || [];

    return (
        <AppLayout title="My Shift & Transaction Log">
            <div className={selectedReceipt ? 'print:hidden' : ''}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <div className="rounded-xl bg-white border border-emerald-100 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-400">
                            My Completed Sales Today
                        </p>
                        <p className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                            ₱{Number(summary.today_sales || 0).toFixed(2)}
                        </p>
                    </div>
                    <div className="rounded-xl bg-white border border-emerald-100 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-400">
                            Transactions Today
                        </p>
                        <p className="text-2xl font-bold font-mono text-slate-900 mt-1">
                            {summary.today_count || 0}
                        </p>
                    </div>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 overflow-x-auto">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                        Shift History &amp; Remittance Status
                    </h2>
                    <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 uppercase text-slate-500">
                                <th className="py-2 pr-3">Shift #</th>
                                <th className="py-2 px-3">Opened / Closed</th>
                                <th className="py-2 px-3 text-right">Expected</th>
                                <th className="py-2 px-3 text-right">Declared</th>
                                <th className="py-2 px-3 text-right">Variance</th>
                                <th className="py-2 pl-3">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shifts.map((sh) => (
                                <tr key={sh.id} className="border-t border-slate-100">
                                    <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                        {sh.shift_number}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500">
                                        <div>
                                            {String(sh.opened_at).replace('T', ' ').slice(0, 16)}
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
                                    <td className="py-2.5 px-3 text-right font-mono">
                                        ₱{Number(sh.expected_cash).toFixed(2)}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono">
                                        {sh.declared_cash !== null
                                            ? `₱${Number(sh.declared_cash).toFixed(2)}`
                                            : '-'}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono font-semibold">
                                        {sh.variance !== null
                                            ? `₱${Number(sh.variance).toFixed(2)}`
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
                            {shifts.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        No POS shifts recorded yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-5 overflow-x-auto">
                    <h2 className="text-base font-bold text-slate-900 mb-3">My POS Receipts</h2>
                    <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 uppercase text-slate-500">
                                <th className="py-2 pr-3">Receipt #</th>
                                <th className="py-2 px-3">Date</th>
                                <th className="py-2 px-3">Shift</th>
                                <th className="py-2 px-3">Status</th>
                                <th className="py-2 px-3 text-right">Total</th>
                                <th className="py-2 pl-3 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {saleRows.map((s) => (
                                <tr key={s.id} className="border-t border-slate-100">
                                    <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                        {s.receipt_number}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500">
                                        {String(s.created_at).replace('T', ' ').slice(0, 19)}
                                    </td>
                                    <td className="py-2.5 px-3 font-mono text-slate-600">
                                        {s.shift?.shift_number || '-'}
                                    </td>
                                    <td className="py-2.5 px-3 uppercase font-semibold">
                                        {s.status}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono font-bold">
                                        ₱{Number(s.total_amount).toFixed(2)}
                                    </td>
                                    <td className="py-2.5 pl-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedReceipt(s)}
                                            className="rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 cursor-pointer"
                                        >
                                            View / Print
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {saleRows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        No POS receipts yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    {sales?.links?.length > 3 && (
                        <div className="mt-4 flex flex-wrap gap-1.5 justify-end">
                            {sales.links.map((link, idx) =>
                                link.url ? (
                                    <Link
                                        key={idx}
                                        href={link.url}
                                        preserveState
                                        className={`px-2.5 py-1 rounded text-xs font-medium border ${
                                            link.active
                                                ? 'bg-emerald-600 text-white border-emerald-600'
                                                : 'bg-white text-slate-700 border-slate-300'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ) : (
                                    <span
                                        key={idx}
                                        className="px-2.5 py-1 rounded text-xs text-slate-400 border border-slate-200"
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                )
                            )}
                        </div>
                    )}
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
