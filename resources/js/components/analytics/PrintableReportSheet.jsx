import { usePreferences } from '../../contexts/PreferencesContext';

const NUMERIC_COL_RE =
    /(total|cost|valuation|qty|on-hand|min level|change|before|after|eligible|claimed|partial|unclaimed|completion|₱|%)/i;
const MONO_NOWRAP_COL_RE = /(date|receipt|shift|ref #|sku)/i;
const STATUS_COL_RE = /^status$/i;

function getStatusPillClass(rawValue) {
    const val = String(rawValue || '')
        .trim()
        .toUpperCase();

    if (val === 'COMPLETED' || val === 'RELEASED' || val === 'APPROVED') {
        return 'bg-emerald-50 text-emerald-800 border-emerald-300';
    }
    if (val === 'VOIDED' || val === 'REJECTED' || val === 'CANCELLED') {
        return 'bg-rose-50 text-rose-800 border-rose-300';
    }
    if (val === 'READY FOR PICKUP' || val === 'PARTIALLY APPROVED') {
        return 'bg-blue-50 text-blue-800 border-blue-300';
    }
    if (val === 'PENDING') {
        return 'bg-amber-50 text-amber-800 border-amber-300';
    }
    return 'bg-slate-100 text-slate-700 border-slate-300';
}

export default function PrintableReportSheet({
    branding = {},
    reportLabel = '',
    schoolYearLabel = '',
    dateFrom = '',
    dateTo = '',
    generatedAt = '',
    preparedBy = '',
    summaryEntries = [],
    columns = [],
    rows = [],
}) {
    const { t } = usePreferences();

    const contactParts = [
        branding.school_telephone ? `Tel: ${branding.school_telephone}` : '',
        branding.school_mobile ? `Mobile: ${branding.school_mobile}` : '',
        branding.school_email || '',
    ].filter(Boolean);

    const periodText = `${dateFrom || t('head.reports.period_start')} ${t('head.reports.period_to')} ${dateTo || t('head.reports.period_latest')}`;
    const kpiGridCols =
        summaryEntries.length === 3
            ? 'grid-cols-3'
            : summaryEntries.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-4';

    return (
        <div className="hidden print:block ss-print-report bg-white text-slate-900">
            {/* Top Emerald Brand Bar */}
            <div className="h-1.5 w-full bg-emerald-700 rounded-full mb-3.5" />

            {/* Official School Letterhead & Report Metadata */}
            <div className="flex items-start justify-between gap-6 pb-3.5 mb-4 border-b-2 border-emerald-800/80">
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

                {/* Right Report Document Info Box */}
                <div className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50/50 px-3.5 py-2.5 text-right min-w-[230px]">
                    <p className="text-[9px] font-extrabold uppercase tracking-widest text-emerald-800">
                        {t('head.reports.print_doc_badge')}
                    </p>
                    <p className="text-[13px] font-extrabold text-slate-900 mt-0.5">
                        {reportLabel}
                    </p>
                    <div className="mt-1.5 space-y-0.5 text-[10px] text-slate-600">
                        <div>
                            <span className="text-slate-500">
                                {t('head.reports.print_sy_label')}{' '}
                            </span>
                            <strong className="text-slate-800">{schoolYearLabel}</strong>
                        </div>
                        <div>
                            <span className="text-slate-500">
                                {t('head.reports.period_label')}{' '}
                            </span>
                            <strong className="text-slate-800">{periodText}</strong>
                        </div>
                        <div>
                            <span className="text-slate-500">
                                {t('head.reports.print_records_label')}{' '}
                            </span>
                            <strong className="font-mono text-slate-800">{rows.length}</strong>
                            <span className="mx-1.5 text-slate-300">|</span>
                            <span className="text-slate-500">
                                {t('head.reports.generated_label')}{' '}
                            </span>
                            <span className="font-mono text-slate-700">{generatedAt}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Executive KPI Summary Strip */}
            {summaryEntries.length > 0 && (
                <div className={`grid ${kpiGridCols} gap-2.5 mb-4 ss-print-avoid-break`}>
                    {summaryEntries.map(([label, value]) => (
                        <div
                            key={label}
                            className="rounded-lg border border-slate-300 border-t-2 border-t-emerald-700 bg-slate-50/80 px-3 py-2"
                        >
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                                {label}
                            </p>
                            <p className="text-[14px] font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                                {value}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            {/* Full Data Table with Repeating Header */}
            <table className="w-full text-left border-collapse border border-slate-300 text-[10px]">
                <thead>
                    <tr className="bg-emerald-900 text-white">
                        <th className="py-2 px-2 text-center font-bold uppercase tracking-wider border border-emerald-800 w-8">
                            #
                        </th>
                        {columns.map((col) => {
                            const isNum = NUMERIC_COL_RE.test(col);
                            const isStatus = STATUS_COL_RE.test(col);
                            return (
                                <th
                                    key={col}
                                    className={`py-2 px-2 font-bold uppercase tracking-wider border border-emerald-800 whitespace-nowrap ${
                                        isNum
                                            ? 'text-right'
                                            : isStatus
                                              ? 'text-center'
                                              : 'text-left'
                                    }`}
                                >
                                    {col}
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody>
                    {rows.length === 0 ? (
                        <tr>
                            <td
                                colSpan={Math.max(1, columns.length) + 1}
                                className="py-6 px-3 text-center text-[11px] text-slate-500 border border-slate-200 italic"
                            >
                                {t('head.reports.print_empty_row')}
                            </td>
                        </tr>
                    ) : (
                        rows.map((row, rIdx) => (
                            <tr
                                key={rIdx}
                                className={rIdx % 2 === 1 ? 'bg-slate-50/90' : 'bg-white'}
                            >
                                <td className="py-1.5 px-2 text-center font-mono tabular-nums text-slate-500 border border-slate-200">
                                    {rIdx + 1}
                                </td>
                                {row.map((cell, cIdx) => {
                                    const colName = columns[cIdx] || '';
                                    const isNum = NUMERIC_COL_RE.test(colName);
                                    const isMono = MONO_NOWRAP_COL_RE.test(colName);
                                    const isStatus = STATUS_COL_RE.test(colName);

                                    if (isStatus) {
                                        return (
                                            <td
                                                key={cIdx}
                                                className="py-1.5 px-2 text-center border border-slate-200 whitespace-nowrap"
                                            >
                                                <span
                                                    className={`inline-block px-1.5 py-0.5 rounded border text-[8.5px] font-bold uppercase tracking-wide ${getStatusPillClass(cell)}`}
                                                >
                                                    {cell}
                                                </span>
                                            </td>
                                        );
                                    }

                                    return (
                                        <td
                                            key={cIdx}
                                            className={`py-1.5 px-2 border border-slate-200 text-slate-800 ${
                                                isNum
                                                    ? 'text-right font-mono tabular-nums font-semibold whitespace-nowrap'
                                                    : isMono
                                                      ? 'font-mono text-[9.5px] whitespace-nowrap'
                                                      : 'leading-snug'
                                            }`}
                                        >
                                            {cell}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))
                    )}
                </tbody>
            </table>

            {/* Formal Signatory & Verification Footer */}
            <div className="mt-7 pt-4 border-t border-slate-300 ss-print-avoid-break">
                <div className="grid grid-cols-2 gap-16 px-4">
                    <div>
                        <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                            {t('head.reports.print_prepared_by')}:
                        </p>
                        <div className="mt-8 border-b border-slate-800 pb-1">
                            <p className="text-[11px] font-bold text-slate-900">
                                {preparedBy || t('head.reports.print_head_role')}
                            </p>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[9.5px] text-slate-600">
                            <span>{t('head.reports.print_head_role')}</span>
                            <span>{t('head.reports.print_date_signed')} ______________</span>
                        </div>
                    </div>

                    <div>
                        <p className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
                            {t('head.reports.print_noted_by')}:
                        </p>
                        <div className="mt-8 border-b border-slate-800 pb-1">
                            <p className="text-[11px] font-bold text-slate-900">&nbsp;</p>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[9.5px] text-slate-600">
                            <span>{t('head.reports.print_admin_role')}</span>
                            <span>{t('head.reports.print_date_signed')} ______________</span>
                        </div>
                    </div>
                </div>

                <div className="mt-5 pt-2 border-t border-dashed border-slate-300 flex items-center justify-between text-[9px] text-slate-500">
                    <span>
                        {t('head.reports.print_system_note')} ·{' '}
                        {branding.school_name || 'StockSync Academy'}
                    </span>
                    <span className="font-mono">
                        {t('head.reports.generated_label')} {generatedAt}
                    </span>
                </div>
            </div>
        </div>
    );
}
