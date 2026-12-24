import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';
import PrintableIssuanceSlip from './PrintableIssuanceSlip';

export default function IssuanceSlipModal({ slip, branding = {}, onClose }) {
    const { t } = usePreferences();
    const confirm = useConfirm();

    if (!slip) return null;

    const getMethodLabel = (method) => {
        const key = `staff.req.method_${method}`;
        const translated = t(key);
        return translated === key ? method : translated;
    };

    const methodLabel = getMethodLabel(slip.pickup_verified_via);

    const handlePrint = async () => {
        const ok = await confirm({
            title: t('staff.req.slip_confirm_title'),
            message: t('staff.req.slip_confirm_msg'),
            confirmLabel: t('staff.req.print_slip_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.req.col_ref'), value: slip.reference_number },
                { label: t('staff.req.col_dept'), value: slip.department?.name || '-' },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 100);
    };

    return (
        <>
            {/* Screen Preview Modal */}
            <div
                onMouseDown={(e) => {
                    if (e.target === e.currentTarget) onClose?.();
                }}
                className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4 print:hidden"
            >
                <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-xl p-6">
                    <div className="text-center border-b border-slate-200 pb-3 mb-4">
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
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mt-0.5">
                            {t('staff.req.slip_heading')}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-y-1.5 text-xs mb-4 border-b border-slate-100 pb-3">
                        <div>
                            <span className="text-slate-400 block">{t('staff.req.col_ref')}</span>
                            <span className="font-mono font-bold text-slate-900">
                                {slip.reference_number}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">{t('staff.req.col_dept')}</span>
                            <span className="font-semibold text-slate-900">
                                {slip.department?.name} ({slip.department?.code})
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">
                                {t('staff.req.slip_requested_by')}
                            </span>
                            <span>{slip.requester_name}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">
                                {t('staff.req.slip_released_at')}
                            </span>
                            <span>
                                {String(slip.released_at || '')
                                    .replace('T', ' ')
                                    .slice(0, 19)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">
                                {t('staff.req.slip_approved_by')}
                            </span>
                            <span>{slip.reviewer?.name || '-'}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block">
                                {t('staff.req.slip_released_by')}
                            </span>
                            <span>{slip.releaser?.name || '-'}</span>
                        </div>
                    </div>

                    <div className="ss-table-wrap mb-4">
                        <table className="ss-table">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('staff.req.slip_col_item')}</th>
                                    <th className="text-right">{t('staff.req.slip_col_req')}</th>
                                    <th className="text-right">{t('staff.req.slip_col_appr')}</th>
                                    <th className="text-right">
                                        {t('staff.req.slip_col_released')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(slip.items || []).map((item, idx) => (
                                    <tr key={item.id}>
                                        <td className="ss-td-num">{idx + 1}</td>
                                        <td>
                                            <span className="font-semibold text-slate-900">
                                                {item.product?.name}
                                            </span>
                                            <span className="text-[11px] text-slate-400 ml-1">
                                                ({item.product?.unit_of_measure})
                                            </span>
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.requested_qty}
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.approved_qty ?? 0}
                                        </td>
                                        <td className="text-right font-mono font-bold text-emerald-700">
                                            {item.released_qty}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-2">
                        <div className="flex justify-between">
                            <span className="text-slate-500">
                                {t('staff.req.slip_received_by')}
                            </span>
                            <span className="font-bold text-slate-900">
                                {slip.received_by_name}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">
                                {t('staff.req.slip_verification')}
                            </span>
                            <span className="uppercase font-semibold text-emerald-700">
                                {methodLabel}
                            </span>
                        </div>
                        {slip.signature_path && (
                            <div className="pt-2 border-t border-slate-200">
                                <p className="text-[11px] text-slate-400 mb-1">
                                    {t('staff.req.slip_signature')}
                                </p>
                                <div className="inline-block rounded bg-white border border-slate-200 p-1 overflow-hidden">
                                    <img
                                        src={`/storage/${slip.signature_path}`}
                                        alt="Receiver signature"
                                        className="h-20 w-auto object-contain bg-white [filter:brightness(1.12)_contrast(1.85)]"
                                    />
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-5 flex gap-2">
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

            {/* Dedicated A4 Print / Save PDF Layout */}
            <PrintableIssuanceSlip slip={slip} branding={branding} methodLabel={methodLabel} />
        </>
    );
}
