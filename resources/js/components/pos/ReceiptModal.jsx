import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ReceiptModal({
    sale,
    branding = {},
    fallbackCashier = '',
    fallbackShift = '',
    onClose,
}) {
    const { t } = usePreferences();
    const confirm = useConfirm();

    if (!sale) return null;

    const handlePrint = async () => {
        const ok = await confirm({
            title: t('pos.receipt.confirm_title'),
            message: t('pos.receipt.confirm_msg'),
            confirmLabel: t('pos.receipt.print_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.shifts.col_receipt'), value: sale.receipt_number },
                { label: t('staff.shifts.col_total'), value: formatCurrency(sale.total_amount) },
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
                        <span className="text-slate-500">{t('staff.shifts.col_receipt')}:</span>
                        <span className="font-mono font-bold text-slate-900">
                            {sale.receipt_number}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">{t('staff.shifts.col_shift_short')}:</span>
                        <span className="font-mono">
                            {sale.shift?.shift_number || fallbackShift || '-'}
                        </span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">{t('pos.receipt.cashier')}</span>
                        <span>{sale.cashier?.name || fallbackCashier || '-'}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">{t('pos.receipt.date')}</span>
                        <span>{String(sale.created_at).replace('T', ' ').slice(0, 19)}</span>
                    </div>
                    {sale.customer_name && (
                        <div className="flex justify-between">
                            <span className="text-slate-500">{t('pos.receipt.customer')}</span>
                            <span>{sale.customer_name}</span>
                        </div>
                    )}
                    {sale.status === 'voided' && (
                        <div className="mt-2 text-center font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded py-1 uppercase">
                            {t('pos.receipt.voided_banner')}
                        </div>
                    )}
                </div>

                <div className="ss-table-wrap mb-3">
                    <table className="ss-table">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>{t('pos.receipt.col_item')}</th>
                                <th className="text-center">{t('pos.receipt.col_qty')}</th>
                                <th className="text-right">{t('staff.shifts.col_total')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(sale.items || []).map((item, idx) => (
                                <tr key={item.id}>
                                    <td className="ss-td-num">{idx + 1}</td>
                                    <td>
                                        <div className="font-medium text-slate-900">
                                            {item.product?.name || t('pos.receipt.col_item')}
                                        </div>
                                        <div className="text-[10px] text-slate-400">
                                            {t('pos.receipt.each', {
                                                price: formatCurrency(item.unit_price),
                                            })}
                                        </div>
                                    </td>
                                    <td className="text-center font-mono">{item.quantity}</td>
                                    <td className="text-right ss-money font-semibold">
                                        {formatCurrency(item.line_total)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="text-xs space-y-1 border-t border-dashed border-slate-300 pt-3">
                    <div className="flex justify-between text-sm font-bold text-slate-900">
                        <span>{t('pos.receipt.total_upper')}</span>
                        <span className="ss-money">{formatCurrency(sale.total_amount)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                        <span>{t('pos.receipt.cash_tendered')}</span>
                        <span className="ss-money">{formatCurrency(sale.amount_tendered)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-emerald-700">
                        <span>{t('pos.cart.change_label')}</span>
                        <span className="ss-money">{formatCurrency(sale.change_amount)}</span>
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
                        {t('pos.receipt.print_btn')}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" />
                        {t('pos.receipt.close_btn')}
                    </button>
                </div>
            </div>
        </div>
    );
}
