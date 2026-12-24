import { CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import { CharCounter } from '../ui/FieldLabel';
import ActionButtons from '../ui/ActionButtons';
import EmptyState from '../ui/EmptyState';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function HeadPosShiftsTable({
    shiftRows = [],
    shiftOffset = 0,
    verifyNotes = {},
    setVerifyNotes,
    statusLabel,
    onVerifyShift,
    hasFilters = false,
    onResetFilters,
}) {
    const { t } = usePreferences();

    return (
        <div className="ss-table-wrap">
            <table className="ss-table min-w-[800px]">
                <thead>
                    <tr>
                        <th className="ss-th-num">#</th>
                        <th>{t('head.pos.col_shift_cashier')}</th>
                        <th className="text-right">{t('staff.shifts.col_expected')}</th>
                        <th className="text-right">{t('staff.shifts.col_declared')}</th>
                        <th className="text-right">{t('staff.shifts.col_variance')}</th>
                        <th>{t('staff.shifts.col_status')}</th>
                        <th className="ss-sticky-action-th">{t('head.pos.col_remittance')}</th>
                    </tr>
                </thead>
                <tbody>
                    {shiftRows.map((sh, idx) => (
                        <tr key={sh.id} className="align-top">
                            <td className="ss-td-num">{shiftOffset + idx + 1}</td>
                            <td className="py-3 pr-3">
                                <div className="font-mono font-semibold text-slate-900">
                                    {sh.shift_number}
                                </div>
                                <div className="text-slate-600">
                                    {t('head.pos.sales_count', {
                                        name: sh.user?.name || '-',
                                        count: sh.sales_count ?? 0,
                                    })}
                                </div>
                            </td>
                            <td className="py-3 px-3 text-right ss-money">
                                {formatCurrency(sh.expected_cash)}
                            </td>
                            <td className="py-3 px-3 text-right ss-money">
                                {sh.declared_cash !== null ? formatCurrency(sh.declared_cash) : '-'}
                            </td>
                            <td className="py-3 px-3 text-right ss-money font-bold">
                                {sh.variance !== null ? (
                                    <span
                                        className={
                                            Number(sh.variance) < 0
                                                ? 'text-rose-700'
                                                : Number(sh.variance) > 0
                                                  ? 'text-blue-700'
                                                  : 'text-emerald-700'
                                        }
                                    >
                                        {formatCurrency(sh.variance)}
                                    </span>
                                ) : (
                                    '-'
                                )}
                            </td>
                            <td className="py-3 px-3 uppercase font-semibold ss-td-nowrap">
                                {statusLabel(sh.status)}
                            </td>
                            <td className="py-3 ss-sticky-action-td">
                                {sh.status === 'closed' ? (
                                    <div className="flex items-center justify-end gap-1.5">
                                        <CharCounter
                                            value={verifyNotes[sh.id] || ''}
                                            maxLength={300}
                                        />
                                        <input
                                            type="text"
                                            maxLength={300}
                                            placeholder={t('head.pos.verify_note_placeholder')}
                                            value={verifyNotes[sh.id] || ''}
                                            onChange={(e) =>
                                                setVerifyNotes((prev) => ({
                                                    ...prev,
                                                    [sh.id]: e.target.value,
                                                }))
                                            }
                                            className="ss-input-sm w-40"
                                        />
                                        <ActionButtons
                                            actions={[
                                                {
                                                    key: 'verify',
                                                    label: t('head.pos.verify_btn'),
                                                    icon: CheckCircle2,
                                                    tone: 'solidEmerald',
                                                    onClick: () => onVerifyShift(sh.id),
                                                },
                                            ]}
                                        />
                                    </div>
                                ) : (
                                    <span className="text-[11px] text-slate-400">
                                        {sh.verifier
                                            ? t('head.pos.verified_by', {
                                                  name: sh.verifier.name,
                                              })
                                            : t('status.open')}
                                    </span>
                                )}
                            </td>
                        </tr>
                    ))}
                    {shiftRows.length === 0 && (
                        <tr>
                            <td colSpan={7} className="ss-td-empty">
                                <EmptyState
                                    icon={Clock}
                                    tone="blue"
                                    title={t('head.pos.empty_shifts_title')}
                                    description={t('head.pos.empty_shifts_desc')}
                                    action={
                                        hasFilters
                                            ? {
                                                  label: t('head.prod.reset_filters'),
                                                  icon: RotateCcw,
                                                  variant: 'outline',
                                                  onClick: onResetFilters,
                                              }
                                            : null
                                    }
                                />
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
