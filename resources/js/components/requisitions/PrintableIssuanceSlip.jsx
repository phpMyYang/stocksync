import { usePreferences } from '../../contexts/PreferencesContext';
import { formatDateTime } from '../../lib/format';

export default function PrintableIssuanceSlip({ slip, branding = {}, methodLabel = '' }) {
    const { t } = usePreferences();

    if (!slip) return null;

    const items = slip.items || [];
    const totalReq = items.reduce((sum, i) => sum + Number(i.requested_qty || 0), 0);
    const totalAppr = items.reduce((sum, i) => sum + Number(i.approved_qty || 0), 0);
    const totalRel = items.reduce((sum, i) => sum + Number(i.released_qty || 0), 0);

    const contactParts = [
        branding.school_telephone ? `Tel: ${branding.school_telephone}` : '',
        branding.school_mobile ? `Mobile: ${branding.school_mobile}` : '',
        branding.school_email || '',
    ].filter(Boolean);

    const releasedAt = formatDateTime(slip.released_at, { seconds: true });

    return (
        <div className="hidden print:block ss-print-report bg-white text-slate-900">
            <style>{`
                @media print {
                    @page {
                        size: A4 portrait;
                        margin: 12mm 14mm;
                    }
                }
            `}</style>

            {/* Top Emerald Accent Bar */}
            <div className="h-1.5 w-full bg-emerald-700 rounded-full mb-4" />

            {/* Official School Letterhead & Slip Reference Box */}
            <div className="flex items-start justify-between gap-5 pb-4 mb-5 border-b-2 border-emerald-800/80">
                <div className="flex items-start gap-3.5 min-w-0">
                    {branding.school_logo && (
                        <img
                            src={`/storage/${branding.school_logo}`}
                            alt={branding.school_name || 'School Logo'}
                            className="h-14 w-14 rounded-lg object-cover border border-slate-300 shrink-0 bg-white"
                        />
                    )}
                    <div className="min-w-0">
                        <h1 className="text-[17px] font-extrabold tracking-tight text-slate-900 leading-snug">
                            {branding.school_name || 'StockSync Academy'}
                        </h1>
                        {branding.receipt_header && (
                            <p className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                                {branding.receipt_header}
                            </p>
                        )}
                        {branding.school_address && (
                            <p className="text-[10px] text-slate-600 mt-0.5 leading-snug">
                                {branding.school_address}
                            </p>
                        )}
                        {contactParts.length > 0 && (
                            <p className="text-[9.5px] text-slate-500 mt-0.5">
                                {contactParts.join('  •  ')}
                            </p>
                        )}
                    </div>
                </div>

                <div className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-right min-w-[210px]">
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-800">
                        {t('staff.req.slip_doc_badge')}
                    </p>
                    <p className="text-[12px] font-extrabold uppercase tracking-wide text-slate-900 mt-0.5">
                        {t('staff.req.slip_heading')}
                    </p>
                    <p className="font-mono text-[13px] font-extrabold text-emerald-900 mt-1">
                        {slip.reference_number}
                    </p>
                    <p className="text-[9.5px] text-slate-600 mt-0.5 font-mono">
                        {releasedAt || '-'}
                    </p>
                </div>
            </div>

            {/* Requisition Metadata Panel */}
            <div className="rounded-lg border border-slate-300 bg-slate-50/70 p-3.5 mb-5 ss-print-avoid-break">
                <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-[11px]">
                    <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                            {t('staff.req.col_dept')}
                        </p>
                        <p className="font-bold text-slate-900 mt-0.5">
                            {slip.department?.name || '-'}
                            {slip.department?.code ? ` (${slip.department.code})` : ''}
                        </p>
                    </div>
                    <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                            {t('staff.req.slip_requested_by')}
                        </p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                            {slip.requester_name || '-'}
                        </p>
                    </div>
                    <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                            {t('staff.req.slip_approved_by')}
                        </p>
                        <p className="font-semibold text-slate-800 mt-0.5">
                            {slip.reviewer?.name || '-'}
                        </p>
                    </div>
                    <div>
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                            {t('staff.req.slip_released_by')}
                        </p>
                        <p className="font-semibold text-slate-800 mt-0.5">
                            {slip.releaser?.name || '-'}
                        </p>
                    </div>
                    {slip.purpose && (
                        <div className="col-span-2 pt-2 border-t border-slate-200">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                                {t('staff.req.slip_purpose')}
                            </p>
                            <p className="text-slate-800 mt-0.5">{slip.purpose}</p>
                        </div>
                    )}
                    {slip.review_remarks && (
                        <div className="col-span-2 pt-2 border-t border-slate-200">
                            <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                                {t('staff.req.slip_remarks')}
                            </p>
                            <p className="text-slate-700 mt-0.5">{slip.review_remarks}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Issued Items Table */}
            <table className="w-full text-left border-collapse border border-slate-300 text-[11px] mb-5">
                <thead>
                    <tr className="bg-emerald-900 text-white">
                        <th className="py-2 px-2.5 text-center font-bold uppercase tracking-wider border border-emerald-800 w-10">
                            #
                        </th>
                        <th className="py-2 px-2.5 font-bold uppercase tracking-wider border border-emerald-800">
                            {t('staff.req.slip_col_item')}
                        </th>
                        <th className="py-2 px-2.5 text-center font-bold uppercase tracking-wider border border-emerald-800 w-20">
                            {t('staff.req.slip_col_unit')}
                        </th>
                        <th className="py-2 px-2.5 text-right font-bold uppercase tracking-wider border border-emerald-800 w-20">
                            {t('staff.req.slip_col_req')}
                        </th>
                        <th className="py-2 px-2.5 text-right font-bold uppercase tracking-wider border border-emerald-800 w-20">
                            {t('staff.req.slip_col_appr')}
                        </th>
                        <th className="py-2 px-2.5 text-right font-bold uppercase tracking-wider border border-emerald-800 w-24">
                            {t('staff.req.slip_col_released')}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((item, idx) => (
                        <tr key={item.id} className={idx % 2 === 1 ? 'bg-slate-50/90' : 'bg-white'}>
                            <td className="py-2 px-2.5 text-center font-mono text-slate-500 border border-slate-200">
                                {idx + 1}
                            </td>
                            <td className="py-2 px-2.5 border border-slate-200">
                                <span className="font-semibold text-slate-900">
                                    {item.product?.name}
                                </span>
                                {item.product?.sku && (
                                    <span className="ml-2 font-mono text-[9.5px] text-slate-500">
                                        [{item.product.sku}]
                                    </span>
                                )}
                            </td>
                            <td className="py-2 px-2.5 text-center text-slate-600 border border-slate-200">
                                {item.product?.unit_of_measure || '-'}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-700 border border-slate-200">
                                {item.requested_qty}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono tabular-nums text-slate-700 border border-slate-200">
                                {item.approved_qty ?? 0}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono tabular-nums font-bold text-emerald-900 border border-slate-200">
                                {item.released_qty}
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="bg-emerald-50/80 font-bold text-slate-900">
                        <td
                            colSpan={3}
                            className="py-2 px-2.5 text-right uppercase tracking-wider text-[10px] border border-slate-300"
                        >
                            {t('staff.req.slip_total_label')}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums border border-slate-300">
                            {totalReq}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums border border-slate-300">
                            {totalAppr}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono tabular-nums text-emerald-900 border border-slate-300">
                            {totalRel}
                        </td>
                    </tr>
                </tfoot>
            </table>

            {/* Pickup Verification & Acknowledgement Box */}
            <div className="rounded-lg border border-slate-300 bg-white p-4 mb-7 ss-print-avoid-break">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2.5 mb-2.5 border-b border-slate-200 text-[11px]">
                    <div>
                        <span className="text-slate-500">{t('staff.req.slip_received_by')} </span>
                        <strong className="text-slate-900">{slip.received_by_name || '-'}</strong>
                    </div>
                    <div>
                        <span className="text-slate-500">{t('staff.req.slip_verification')} </span>
                        <span className="inline-block px-2 py-0.5 rounded border border-emerald-300 bg-emerald-50 text-emerald-900 text-[9.5px] font-bold uppercase tracking-wide">
                            {methodLabel}
                        </span>
                    </div>
                </div>

                <p className="text-[10px] text-slate-600 italic leading-relaxed">
                    {t('staff.req.slip_ack_note')}
                </p>

                {slip.signature_path && (
                    <div className="mt-3 pt-2.5 border-t border-dashed border-slate-200 flex items-end justify-between gap-4">
                        <div>
                            <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                                {t('staff.req.slip_signature')}
                            </p>
                            <div className="inline-block rounded border border-slate-300 bg-white px-2 py-1 overflow-hidden">
                                <img
                                    src={`/media/requisitions/${slip.id}/signature?v=${encodeURIComponent(slip.signature_path)}`}
                                    alt="Receiver signature"
                                    className="h-16 w-auto object-contain bg-white [filter:brightness(1.12)_contrast(1.85)]"
                                />
                            </div>
                        </div>
                        <div className="text-right text-[9.5px] text-slate-500 font-mono">
                            <div>REF: {slip.reference_number}</div>
                            <div>{releasedAt}</div>
                        </div>
                    </div>
                )}
            </div>

            {/* Formal 3-Column Signatories */}
            <div className="grid grid-cols-3 gap-8 pt-2 ss-print-avoid-break">
                <div>
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                        {t('staff.req.slip_sig_approved')}:
                    </p>
                    <div className="mt-9 border-b border-slate-800 pb-1">
                        <p className="text-[11px] font-bold text-slate-900">
                            {slip.reviewer?.name || '\u00A0'}
                        </p>
                    </div>
                    <p className="text-[9.5px] text-slate-600 mt-1">
                        {t('staff.req.slip_role_head')}
                    </p>
                </div>

                <div>
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                        {t('staff.req.slip_sig_released')}:
                    </p>
                    <div className="mt-9 border-b border-slate-800 pb-1">
                        <p className="text-[11px] font-bold text-slate-900">
                            {slip.releaser?.name || '\u00A0'}
                        </p>
                    </div>
                    <p className="text-[9.5px] text-slate-600 mt-1">
                        {t('staff.req.slip_role_staff')}
                    </p>
                </div>

                <div>
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                        {t('staff.req.slip_sig_received')}:
                    </p>
                    <div className="mt-9 border-b border-slate-800 pb-1">
                        <p className="text-[11px] font-bold text-slate-900">
                            {slip.received_by_name || '\u00A0'}
                        </p>
                    </div>
                    <p className="text-[9.5px] text-slate-600 mt-1">
                        {t('staff.req.slip_role_receiver')}
                    </p>
                </div>
            </div>

            {/* Document Footer */}
            <div className="mt-7 pt-2.5 border-t border-dashed border-slate-300 flex items-center justify-between text-[9px] text-slate-500 ss-print-avoid-break">
                <span>
                    {t('staff.req.slip_system_note')} ·{' '}
                    {branding.school_name || 'StockSync Academy'}
                </span>
                {branding.receipt_footer && <span>{branding.receipt_footer}</span>}
            </div>
        </div>
    );
}
