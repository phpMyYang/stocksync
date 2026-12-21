import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';

export default function ReceiptModal({
    sale,
    branding = {},
    fallbackCashier = '',
    fallbackShift = '',
    onClose,
}) {
    const confirm = useConfirm();

    if (!sale) return null;

    const handlePrint = async () => {
        const ok = await confirm({
            title: 'Print POS Sales Receipt?',
            message: 'Open the print dialog for this customer receipt.',
            confirmLabel: 'Print Receipt',
            tone: 'emerald',
            details: [
                { label: 'Receipt #', value: sale.receipt_number },
                { label: 'Total', value: `₱${Number(sale.total_amount).toFixed(2)}` },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 80);
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
            <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-lg p-5 print:shadow-none print:border-0 print:max-w-xs print:mx-auto">
                <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
                    {branding.school_logo && (
                        <img
                            src={`/storage/${branding.school_logo}`}
                            alt={branding.school_name}
                            className="h-10 w-10 rounded-lg object-cover mx-auto mb-1.5"
                        />
                    )}
                    <h2 className="text-base font-extrabold text-slate-900">
                        {branding.school_name || 'StockSync Academy'}
                    </h2>
                    {branding.receipt_header && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            {branding.receipt_header}
                        </p>
                    )}
                </div>

                <div className="text-xs space-y-1 border-b border-dashed border-slate-300 pb-3 mb-3">
                    <div className="flex justify-between">
                        <span className="text-slate-500">Receipt #:</span>
                        <span className="font-mono font-bold text-slate-900">
                            {sale.receipt_number}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Shift:</span>
                        <span className="font-mono">
                            {sale.shift?.shift_number || fallbackShift || '-'}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Cashier:</span>
                        <span>{sale.cashier?.name || fallbackCashier || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Date:</span>
                        <span>{String(sale.created_at).replace('T', ' ').slice(0, 19)}</span>
                    </div>
                    {sale.customer_name && (
                        <div className="flex justify-between">
                            <span className="text-slate-500">Customer:</span>
                            <span>{sale.customer_name}</span>
                        </div>
                    )}
                    {sale.status === 'voided' && (
                        <div className="mt-2 text-center font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded py-1 uppercase">
                            VOIDED RECEIPT
                        </div>
                    )}
                </div>

                <div className="ss-table-wrap mb-3">
                    <table className="ss-table">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>Item</th>
                                <th className="text-center">Qty</th>
                                <th className="text-right">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(sale.items || []).map((item, idx) => (
                                <tr key={item.id}>
                                    <td className="ss-td-num">{idx + 1}</td>
                                    <td>
                                        <div className="font-medium text-slate-900">
                                            {item.product?.name || 'Item'}
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                            ₱{Number(item.unit_price).toFixed(2)} ea
                                        </div>
                                    </td>
                                    <td className="text-center font-mono">{item.quantity}</td>
                                    <td className="text-right font-mono font-semibold">
                                        ₱{Number(item.line_total).toFixed(2)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="text-xs space-y-1 border-t border-dashed border-slate-300 pt-3">
                    <div className="flex justify-between text-sm font-bold text-slate-900">
                        <span>TOTAL</span>
                        <span className="font-mono">₱{Number(sale.total_amount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                        <span>Cash Tendered</span>
                        <span className="font-mono">
                            ₱{Number(sale.amount_tendered).toFixed(2)}
                        </span>
                    </div>
                    <div className="flex justify-between font-semibold text-emerald-700">
                        <span>Change</span>
                        <span className="font-mono">₱{Number(sale.change_amount).toFixed(2)}</span>
                    </div>
                </div>

                {branding.receipt_footer && (
                    <p className="text-center text-[11px] text-slate-500 mt-4 pt-3 border-t border-dashed border-slate-200">
                        {branding.receipt_footer}
                    </p>
                )}

                <div className="mt-5 flex gap-2 print:hidden">
                    <button
                        type="button"
                        onClick={handlePrint}
                        className="ss-btn flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        Print Receipt
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" />
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
