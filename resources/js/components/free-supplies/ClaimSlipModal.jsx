import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

function formatStudentName(student) {
    if (!student) return '-';
    if (student.full_name) return student.full_name;
    return [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ');
}

export default function ClaimSlipModal({ slip, branding = {}, onClose }) {
    const { t } = usePreferences();
    const confirm = useConfirm();

    if (!slip) return null;

    const claimRef = slip.reference_number || slip.claim_reference || '-';

    const handlePrint = async () => {
        const ok = await confirm({
            title: t('staff.free.slip_print_title'),
            message: t('staff.free.slip_print_msg'),
            confirmLabel: t('staff.free.print_slip'),
            tone: 'emerald',
            details: [
                { label: t('staff.free.col_claim_ref'), value: claimRef },
                { label: t('staff.free.col_student'), value: formatStudentName(slip.student) },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 80);
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-6 print:shadow-none print:border-0 print:max-w-full">
                <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-4">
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
                        {t('staff.free.slip_heading')}
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-y-1.5 text-xs mb-4 border-b border-dashed border-slate-300 pb-3">
                    <div>
                        <span className="text-slate-400 block">
                            {t('staff.free.col_claim_ref')}
                        </span>
                        <span className="font-mono font-bold text-slate-900">{claimRef}</span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">{t('staff.req.col_status')}</span>
                        <span
                            className={`uppercase font-bold ${
                                slip.status === 'claimed' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                        >
                            {slip.status === 'claimed'
                                ? t('staff.free.slip_fully_claimed')
                                : t('staff.free.slip_partial_claim')}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">{t('staff.free.slip_lrn')}</span>
                        <span className="font-mono font-semibold">
                            {slip.student?.student_number}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">
                            {t('staff.free.slip_student_name')}
                        </span>
                        <span className="font-semibold text-slate-900">
                            {formatStudentName(slip.student)}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">
                            {t('staff.free.slip_grade_section')}
                        </span>
                        <span>
                            {slip.student?.grade_level} — {slip.student?.section}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">{t('staff.free.col_campaign')}</span>
                        <span className="font-semibold">{slip.campaign?.name}</span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">
                            {t('staff.free.slip_released_by')}
                        </span>
                        <span>{slip.releaser?.name || '-'}</span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">
                            {t('staff.free.slip_datetime')}
                        </span>
                        <span>
                            {String(slip.claimed_at || '')
                                .replace('T', ' ')
                                .slice(0, 19)}
                        </span>
                    </div>
                </div>

                <div className="ss-table-wrap mb-4">
                    <table className="ss-table">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>{t('staff.free.col_kit_item')}</th>
                                <th className="text-right">{t('staff.free.col_entitled')}</th>
                                <th className="text-right">{t('staff.free.col_claimed')}</th>
                                <th className="text-right">{t('staff.free.slip_col_balance')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(slip.items || []).map((item, idx) => {
                                const balance = Math.max(
                                    0,
                                    Number(item.required_qty) - Number(item.claimed_qty)
                                );
                                return (
                                    <tr key={item.id}>
                                        <td className="ss-td-num">{idx + 1}</td>
                                        <td className="font-medium text-slate-900">
                                            {item.product?.name}{' '}
                                            <span className="text-[10px] text-slate-400">
                                                ({item.product?.unit_of_measure})
                                            </span>
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.required_qty}
                                        </td>
                                        <td className="text-right font-mono font-bold text-emerald-700">
                                            {item.claimed_qty}
                                        </td>
                                        <td className="text-right font-mono text-amber-700">
                                            {balance}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>

                {slip.remarks && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-4">
                        <strong>{t('staff.free.slip_remarks')}</strong> {slip.remarks}
                    </p>
                )}

                <div className="pt-6 grid grid-cols-2 gap-6 text-center text-[11px] text-slate-500">
                    <div>
                        <div className="border-t border-slate-400 pt-1">
                            {t('staff.free.slip_sig_student')}
                        </div>
                    </div>
                    <div>
                        <div className="border-t border-slate-400 pt-1">
                            {t('staff.free.slip_sig_staff')}
                        </div>
                    </div>
                </div>

                <div className="mt-5 flex gap-2 print:hidden">
                    <button
                        type="button"
                        onClick={handlePrint}
                        className="ss-btn flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        {t('staff.free.print_slip')}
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
