import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

const STORAGE_KEY = 'stocksync_receipt_width';
const PX_TO_MM = 25.4 / 96;

function readSavedPaperWidth() {
    if (typeof window === 'undefined') return 80;
    return window.localStorage.getItem(STORAGE_KEY) === '58' ? 58 : 80;
}

export default function IssuanceSlipModal({ slip, branding = {}, onClose }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const printableRef = useRef(null);
    const [paperWidth, setPaperWidth] = useState(readSavedPaperWidth);
    const [pageHeightMm, setPageHeightMm] = useState(170);

    const measureSlipHeight = useCallback(() => {
        const el = printableRef.current;
        if (!el) return;
        const measuredMm = Math.ceil(el.scrollHeight * PX_TO_MM) + 20;
        setPageHeightMm(Math.max(110, measuredMm));
    }, []);

    useLayoutEffect(() => {
        if (!slip) return;
        measureSlipHeight();
    }, [slip, paperWidth, measureSlipHeight]);

    useEffect(() => {
        if (!slip) return undefined;
        const timer = setTimeout(measureSlipHeight, 120);
        const onKeyDown = (e) => {
            if (e.key === 'Escape') onClose?.();
        };
        window.addEventListener('beforeprint', measureSlipHeight);
        window.addEventListener('keydown', onKeyDown);
        return () => {
            clearTimeout(timer);
            window.removeEventListener('beforeprint', measureSlipHeight);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [slip, paperWidth, measureSlipHeight, onClose]);

    if (!slip) return null;

    const isMini = paperWidth === 58;

    const getMethodLabel = (method) => {
        const key = `staff.req.method_${method}`;
        const translated = t(key);
        return translated === key ? method : translated;
    };

    const changePaperWidth = (width) => {
        setPaperWidth(width);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(STORAGE_KEY, String(width));
        }
    };

    const handlePrint = async () => {
        measureSlipHeight();
        const ok = await confirm({
            title: t('staff.req.slip_confirm_title'),
            message: t('staff.req.slip_confirm_msg'),
            confirmLabel: t('staff.req.print_slip_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.req.col_ref'), value: slip.reference_number },
                { label: t('staff.req.col_dept'), value: slip.department?.name || '-' },
                {
                    label: t('pos.receipt.paper_size').replace(/:$/, ''),
                    value: isMini ? t('pos.receipt.size_58mm') : t('pos.receipt.size_80mm'),
                },
            ],
        });
        if (!ok) return;
        measureSlipHeight();
        setTimeout(() => window.print(), 80);
    };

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
            .ss-issuance-modal-backdrop {
                position: static !important;
                display: block !important;
                width: ${paperWidth}mm !important;
                padding: 0 !important;
                margin: 0 !important;
                background: #ffffff !important;
                overflow: visible !important;
            }
            .ss-issuance-print-sheet {
                width: ${paperWidth}mm !important;
                max-width: ${paperWidth}mm !important;
                max-height: none !important;
                height: auto !important;
                display: block !important;
                overflow: visible !important;
                margin: 0 !important;
                padding: ${isMini ? '3.5mm 2.5mm 5mm' : '4.5mm 4mm 6mm'} !important;
                border: 0 !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                background: #ffffff !important;
                color: #0f172a !important;
            }
            .ss-issuance-print-scroll {
                max-height: none !important;
                height: auto !important;
                overflow: visible !important;
                padding: 0 !important;
            }
            .ss-issuance-print-sheet * {
                color-scheme: light !important;
            }
        }
    `;

    return (
        <div
            className="ss-issuance-modal-backdrop fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-3 sm:p-4 print:static print:bg-white print:p-0"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
        >
            <style>{printStyles}</style>

            <div
                className={`ss-issuance-print-sheet w-full ${
                    isMini ? 'max-w-[270px]' : 'max-w-[360px]'
                } max-h-[92vh] flex flex-col overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-2xl transition-[max-width] duration-150`}
            >
                <div className="shrink-0 px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 print:hidden">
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
                            aria-label={t('pos.receipt.close_btn')}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                <div className="ss-issuance-print-scroll flex-1 overflow-y-auto px-4 py-4">
                    <div ref={printableRef} className={isMini ? 'text-[10px]' : 'text-[11px]'}>
                        <div className="text-center border-b border-dashed border-slate-300 pb-2.5 mb-2.5">
                            {branding.school_logo && (
                                <img
                                    src={`/storage/${branding.school_logo}`}
                                    alt={branding.school_name}
                                    onLoad={measureSlipHeight}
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
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mt-0.5">
                                {t('staff.req.slip_heading')}
                            </p>
                            {branding.receipt_header && (
                                <p className="text-[9.5px] text-slate-500 mt-0.5 leading-snug">
                                    {branding.receipt_header}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1 border-b border-dashed border-slate-300 pb-2.5 mb-2.5">
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.col_ref')}:
                                </span>
                                <span className="font-mono font-bold text-slate-900 text-right truncate">
                                    {slip.reference_number}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.col_dept')}:
                                </span>
                                <span className="font-semibold text-slate-900 text-right break-words">
                                    {slip.department?.name}
                                    {slip.department?.code ? ` (${slip.department.code})` : ''}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.slip_requested_by')}:
                                </span>
                                <span className="text-right break-words">
                                    {slip.requester_name}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.slip_approved_by')}:
                                </span>
                                <span className="text-right truncate">
                                    {slip.reviewer?.name || '-'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.slip_released_by')}:
                                </span>
                                <span className="text-right truncate">
                                    {slip.releaser?.name || '-'}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.slip_released_at')}:
                                </span>
                                <span className="font-mono text-right">
                                    {String(slip.released_at || '')
                                        .replace('T', ' ')
                                        .slice(0, 19)}
                                </span>
                            </div>
                        </div>

                        <table className="w-full border-collapse mb-2.5">
                            <thead>
                                <tr className="border-b border-dashed border-slate-300 text-[9.5px] uppercase text-slate-500">
                                    <th className="py-1 pr-1 text-left font-bold">
                                        {t('staff.req.slip_col_item')}
                                    </th>
                                    <th className="py-1 px-1 text-right font-bold whitespace-nowrap">
                                        {t('staff.req.slip_col_req')}
                                    </th>
                                    <th className="py-1 px-1 text-right font-bold whitespace-nowrap">
                                        {t('staff.req.slip_col_appr')}
                                    </th>
                                    <th className="py-1 pl-1 text-right font-bold whitespace-nowrap">
                                        {t('staff.req.slip_col_released')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(slip.items || []).map((item) => (
                                    <tr
                                        key={item.id}
                                        className="border-b border-dotted border-slate-200 align-top"
                                    >
                                        <td className="py-1.5 pr-1">
                                            <div className="font-semibold text-slate-900 leading-snug">
                                                {item.product?.name}
                                            </div>
                                            {item.product?.unit_of_measure && (
                                                <div className="text-[9.5px] text-slate-500">
                                                    ({item.product.unit_of_measure})
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-1.5 px-1 text-right font-mono tabular-nums">
                                            {item.requested_qty}
                                        </td>
                                        <td className="py-1.5 px-1 text-right font-mono tabular-nums">
                                            {item.approved_qty ?? 0}
                                        </td>
                                        <td className="py-1.5 pl-1 text-right font-mono tabular-nums font-bold text-emerald-700">
                                            {item.released_qty}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="pt-2.5 border-t border-dashed border-slate-300 space-y-1">
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.slip_received_by')}
                                </span>
                                <span className="font-bold text-slate-900 text-right break-words">
                                    {slip.received_by_name}
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span className="text-slate-500 shrink-0">
                                    {t('staff.req.slip_verification')}
                                </span>
                                <span className="uppercase font-semibold text-emerald-700 text-right">
                                    {getMethodLabel(slip.pickup_verified_via)}
                                </span>
                            </div>
                        </div>

                        {slip.signature_path && (
                            <div className="pt-3 mt-2.5 border-t border-dashed border-slate-300 text-center text-[10px] text-slate-500">
                                <div className="max-w-[200px] mx-auto">
                                    <img
                                        src={`/storage/${slip.signature_path}`}
                                        alt={t('staff.req.slip_signature')}
                                        onLoad={measureSlipHeight}
                                        style={{ backgroundColor: '#ffffff' }}
                                        className="h-14 max-w-full mx-auto mb-1.5 border border-slate-200 rounded p-1 object-contain"
                                    />
                                    <div className="border-t border-slate-400 pt-1">
                                        <span className="block font-semibold text-slate-800 truncate">
                                            {slip.received_by_name}
                                        </span>
                                        <span>
                                            {t('staff.req.slip_signature').replace(/:$/, '')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="shrink-0 px-4 py-3 border-t border-slate-100 flex gap-2 print:hidden">
                    <button
                        type="button"
                        onClick={handlePrint}
                        className="ss-btn flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        {t('staff.req.print_slip_btn')}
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
