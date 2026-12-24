import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

const STORAGE_KEY = 'stocksync_receipt_width';
const PX_TO_MM = 25.4 / 96;

function readSavedPaperWidth() {
    if (typeof window === 'undefined') return 80;
    return window.localStorage.getItem(STORAGE_KEY) === '58' ? 58 : 80;
}

export default function ReceiptModal({
    sale,
    branding = {},
    fallbackCashier = '',
    fallbackShift = '',
    onClose,
}) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const printableRef = useRef(null);
    const [paperWidth, setPaperWidth] = useState(readSavedPaperWidth);
    const [pageHeightMm, setPageHeightMm] = useState(140);

    const measureReceiptHeight = useCallback(() => {
        const el = printableRef.current;
        if (!el) return;
        const measuredMm = Math.ceil(el.scrollHeight * PX_TO_MM) + 18;
        setPageHeightMm(Math.max(95, measuredMm));
    }, []);

    useLayoutEffect(() => {
        if (!sale) return;
        measureReceiptHeight();
    }, [sale, paperWidth, measureReceiptHeight]);

    useEffect(() => {
        if (!sale) return undefined;
        const timer = setTimeout(measureReceiptHeight, 120);
        window.addEventListener('beforeprint', measureReceiptHeight);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('beforeprint', measureReceiptHeight);
        };
    }, [sale, paperWidth, measureReceiptHeight]);

    if (!sale) return null;

    const changePaperWidth = (width) => {
        setPaperWidth(width);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(STORAGE_KEY, String(width));
        }
    };

    const handlePrint = async () => {
        measureReceiptHeight();
        const ok = await confirm({
            title: t('pos.receipt.confirm_title'),
            message: t('pos.receipt.confirm_msg'),
            confirmLabel: t('pos.receipt.print_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.shifts.col_receipt'), value: sale.receipt_number },
                { label: t('staff.shifts.col_total'), value: formatCurrency(sale.total_amount) },
                {
                    label: t('pos.receipt.paper_size').replace(/:$/, ''),
                    value:
                        paperWidth === 58 ? t('pos.receipt.size_58mm') : t('pos.receipt.size_80mm'),
                },
            ],
        });
        if (!ok) return;
        measureReceiptHeight();
        setTimeout(() => window.print(), 80);
    };

    const isMini = paperWidth === 58;
    const printStyles = `
        @media print {
            @page {
                size: ${paperWidth}mm ${pageHeightMm}mm;
                margin: 0 !important;
            }
            html,
            html.dark,
            body,
            html.dark body {
                width: ${paperWidth}mm !important;
                min-width: ${paperWidth}mm !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #ffffff !important;
                color: #0f172a !important;
                color-scheme: light !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
            }
            .ss-receipt-modal-backdrop {
                position: static !important;
                display: block !important;
                width: ${paperWidth}mm !important;
                padding: 0 !important;
                margin: 0 !important;
                background: #ffffff !important;
            }
            .ss-receipt-print-sheet {
                width: ${paperWidth}mm !important;
                max-width: ${paperWidth}mm !important;
                margin: 0 !important;
                padding: ${isMini ? '3.5mm 2.5mm 5mm' : '4.5mm 4mm 6mm'} !important;
                border: 0 !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                background: #ffffff !important;
                color: #0f172a !important;
            }
            .ss-receipt-print-sheet * {
                color-scheme: light !important;
            }
        }
    `;

    return (
        <div className="ss-receipt-modal-backdrop fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0 print:overflow-visible">
            <style>{printStyles}</style>

            <div
                className={`ss-receipt-print-sheet w-full ${
                    isMini ? 'max-w-[260px]' : 'max-w-[330px]'
                } max-h-[92vh] flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-2xl transition-[max-width] duration-150 print:max-h-none print:block print:overflow-visible`}
            >
                <div className="shrink-0 px-5 pt-4 pb-3 border-b border-slate-100 flex items-center justify-between gap-2 print:hidden">
                    <span className="text-[11px] font-semibold text-slate-500">
                        {t('pos.receipt.paper_size')}
                    </span>
                    <div className="flex items-center gap-1.5">
                        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold">
                            {[
                                { value: 80, label: t('pos.receipt.size_80mm') },
                                { value: 58, label: t('pos.receipt.size_58mm') },
                            ].map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => changePaperWidth(opt.value)}
                                    className={`px-2 py-1 rounded-md cursor-pointer transition ${
                                        paperWidth === opt.value
                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={t('common.close')}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-3 print:overflow-visible print:p-0">
                    <div ref={printableRef} className={isMini ? 'text-[10px]' : 'text-[11px]'}>
                        <div className="text-center border-b border-dashed border-slate-300 pb-2.5 mb-2.5">
                            {branding.school_logo && (
                                <img
                                    src={`/storage/${branding.school_logo}`}
                                    alt={branding.school_name}
                                    onLoad={measureReceiptHeight}
                                    className={`${
                                        isMini ? 'h-8 w-8' : 'h-10 w-10'
                                    } rounded-lg object-cover mx-auto mb-1.5`}
                                />
                            )}
                            <h2
                                className={`${
                                    isMini ? 'text-xs' : 'text-sm'
                                } font-extrabold text-slate-900 leading-tight`}
                            >
                                {branding.school_name || 'StockSync Academy'}
                            </h2>
                            {branding.receipt_header && (
                                <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                                    {branding.receipt_header}
                                </p>
                            )}
                        </div>

                        <div className="space-y-0.5 border-b border-dashed border-slate-300 pb-2.5 mb-2.5">
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.shifts.col_receipt')}:
                                </span>
                                <span className="font-mono font-bold text-slate-900 text-right truncate">
                                    {sale.receipt_number}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.shifts.col_shift_short')}:
                                </span>
                                <span className="font-mono text-right truncate">
                                    {sale.shift?.shift_number || fallbackShift || '-'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('pos.receipt.cashier')}
                                </span>
                                <span className="text-right truncate">
                                    {sale.cashier?.name || fallbackCashier || '-'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('pos.receipt.date')}
                                </span>
                                <span className="font-mono text-right">
                                    {formatDateTime(sale.created_at, { seconds: true })}
                                </span>
                            </div>
                            {sale.customer_name && (
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500 shrink-0">
                                        {t('pos.receipt.customer')}
                                    </span>
                                    <span className="text-right truncate">
                                        {sale.customer_name}
                                    </span>
                                </div>
                            )}
                            {sale.status === 'voided' && (
                                <div className="mt-2 text-center font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded py-1 uppercase">
                                    {t('pos.receipt.voided_banner')}
                                </div>
                            )}
                        </div>

                        <table className="w-full border-collapse mb-2.5">
                            <thead>
                                <tr className="border-b border-dashed border-slate-300 text-[10px] uppercase text-slate-500">
                                    <th className="py-1 pr-1 text-left font-bold">
                                        {t('pos.receipt.col_item')}
                                    </th>
                                    <th className="py-1 px-1 text-center font-bold w-8">
                                        {t('pos.receipt.col_qty')}
                                    </th>
                                    <th className="py-1 pl-1 text-right font-bold whitespace-nowrap">
                                        {t('staff.shifts.col_total')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(sale.items || []).map((item) => (
                                    <tr
                                        key={item.id}
                                        className="border-b border-dotted border-slate-200 align-top"
                                    >
                                        <td className="py-1.5 pr-1">
                                            <div className="font-semibold text-slate-900 leading-snug">
                                                {item.product?.name || t('pos.receipt.col_item')}
                                            </div>
                                            <div className="text-[9.5px] text-slate-500 font-mono">
                                                {t('pos.receipt.each', {
                                                    price: formatCurrency(item.unit_price),
                                                })}
                                            </div>
                                        </td>
                                        <td className="py-1.5 px-1 text-center font-mono tabular-nums">
                                            {item.quantity}
                                        </td>
                                        <td className="py-1.5 pl-1 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                                            {formatCurrency(item.line_total)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="space-y-1 border-t border-dashed border-slate-300 pt-2.5">
                            <div
                                className={`flex justify-between ${
                                    isMini ? 'text-xs' : 'text-sm'
                                } font-extrabold text-slate-900`}
                            >
                                <span>{t('pos.receipt.total_upper')}</span>
                                <span className="font-mono tabular-nums">
                                    {formatCurrency(sale.total_amount)}
                                </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                                <span>{t('pos.receipt.cash_tendered')}</span>
                                <span className="font-mono tabular-nums">
                                    {formatCurrency(sale.amount_tendered)}
                                </span>
                            </div>
                            <div className="flex justify-between font-bold text-emerald-700">
                                <span>{t('pos.cart.change_label')}</span>
                                <span className="font-mono tabular-nums">
                                    {formatCurrency(sale.change_amount)}
                                </span>
                            </div>
                        </div>

                        {branding.receipt_footer && (
                            <p className="text-center text-[10px] text-slate-500 mt-3 pt-2.5 border-t border-dashed border-slate-300 leading-snug">
                                {branding.receipt_footer}
                            </p>
                        )}
                    </div>
                </div>

                <div className="shrink-0 px-5 py-3 border-t border-slate-100 flex gap-2 print:hidden">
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
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
}
