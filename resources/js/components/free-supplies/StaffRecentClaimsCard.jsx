import { useMemo } from 'react';
import { Filter, Gift, Printer, RotateCcw, Search } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import PremiumSelect from '../ui/PremiumSelect';
import ActionButtons from '../ui/ActionButtons';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { ServerPagination } from '../ui/Pagination';
import { getRowOffset } from '../ui/TableUtils';
import { usePreferences } from '../../contexts/PreferencesContext';
import { formatDateTime } from '../../lib/format';

function formatStudentName(student) {
    if (!student) return '-';
    if (student.full_name) return student.full_name;
    return [student.first_name, student.middle_name, student.last_name, student.suffix]
        .filter(Boolean)
        .join(' ');
}

function formatGradeStrandSection(student) {
    if (!student) return '-';
    const gradeStrand = [student.grade_level, student.strand].filter(Boolean).join(' · ');
    return [gradeStrand, student.section].filter(Boolean).join(' — ') || '-';
}

export default function StaffRecentClaimsCard({
    myClaims = null,
    claimSearch = '',
    onClaimSearchChange,
    claimStatus = '',
    onClaimStatusChange,
    onClearFilters,
    onPrintSlip,
}) {
    const { t } = usePreferences();
    const claimRows = Array.isArray(myClaims) ? myClaims : myClaims?.data || [];
    const claimOffset = getRowOffset(myClaims);
    const hasClaimFilters = Boolean(claimSearch.trim() || claimStatus);

    const claimStatusOptions = useMemo(
        () => [
            { value: '', label: t('staff.shifts.status_all') },
            { value: 'claimed', label: t('staff.free.status_claimed') },
            { value: 'partial', label: t('staff.free.status_partial') },
        ],
        [t]
    );

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={Gift}
                title={t('staff.free.recent_title')}
                subtitle={t('staff.free.recent_sub')}
                tone="violet"
            />
            <div className="ss-card-body space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1 min-w-0">
                        <FieldLabel icon={Search} size="xs">
                            {t('staff.free.col_claim_ref')}
                        </FieldLabel>
                        <input
                            type="text"
                            value={claimSearch}
                            onChange={(e) => onClaimSearchChange(e.target.value)}
                            placeholder={t('staff.free.claim_search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div className="w-full sm:w-56 shrink-0">
                        <FieldLabel icon={Filter} size="xs">
                            {t('staff.req.col_status')}
                        </FieldLabel>
                        <PremiumSelect
                            value={claimStatus}
                            onChange={onClaimStatusChange}
                            options={claimStatusOptions}
                            placeholder={t('staff.shifts.status_all')}
                        />
                    </div>
                    {hasClaimFilters && (
                        <button
                            type="button"
                            onClick={onClearFilters}
                            className="ss-btn shrink-0 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t('staff.shifts.clear_filters')}
                        </button>
                    )}
                </div>

                <div className="ss-table-wrap">
                    <table className="ss-table min-w-[740px]">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>{t('staff.free.col_claim_ref')}</th>
                                <th>{t('staff.free.col_student')}</th>
                                <th>{t('staff.free.col_campaign')}</th>
                                <th>{t('staff.req.col_status')}</th>
                                <th className="ss-sticky-action-th">{t('staff.free.col_slip')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {claimRows.map((clm, idx) => (
                                <tr key={clm.id}>
                                    <td className="ss-td-num">{claimOffset + idx + 1}</td>
                                    <td className="py-2.5 pr-3 ss-td-nowrap">
                                        <div className="font-mono font-semibold text-slate-900">
                                            {clm.reference_number}
                                        </div>
                                        {clm.claimed_at && (
                                            <div className="font-mono text-[11px] text-slate-400">
                                                {formatDateTime(clm.claimed_at)}
                                            </div>
                                        )}
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <div className="font-semibold text-slate-900">
                                            {formatStudentName(clm.student)}
                                        </div>
                                        <div className="font-mono text-[11px] text-slate-500">
                                            {t('staff.free.student_id_prefix')}{' '}
                                            {clm.student?.student_number || '-'}
                                            {clm.student?.lrn && (
                                                <>
                                                    {' '}
                                                    · {t('staff.free.lrn_prefix')} {clm.student.lrn}
                                                </>
                                            )}
                                        </div>
                                        <div className="text-[11px] text-slate-400">
                                            {formatGradeStrandSection(clm.student)}
                                        </div>
                                    </td>
                                    <td className="py-2.5 px-3">{clm.campaign?.name}</td>
                                    <td className="py-2.5 px-3 ss-td-nowrap">
                                        <span
                                            className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                clm.status === 'claimed'
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            {clm.status === 'claimed'
                                                ? t('staff.free.status_claimed')
                                                : t('staff.free.status_partial')}
                                        </span>
                                    </td>
                                    <td className="py-2.5 ss-sticky-action-td">
                                        <ActionButtons
                                            actions={[
                                                {
                                                    key: 'print',
                                                    label: t('staff.free.print_slip'),
                                                    icon: Printer,
                                                    tone: 'default',
                                                    onClick: () => onPrintSlip(clm),
                                                },
                                            ]}
                                        />
                                    </td>
                                </tr>
                            ))}
                            {claimRows.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="ss-td-empty">
                                        <EmptyState
                                            icon={Gift}
                                            tone="violet"
                                            title={
                                                hasClaimFilters
                                                    ? t('staff.shifts.filtered_empty_title')
                                                    : t('staff.free.empty_claims_title')
                                            }
                                            description={
                                                hasClaimFilters
                                                    ? t('staff.shifts.filtered_empty_desc')
                                                    : t('staff.free.empty_claims_desc')
                                            }
                                            action={
                                                hasClaimFilters
                                                    ? {
                                                          label: t('staff.shifts.clear_filters'),
                                                          icon: RotateCcw,
                                                          variant: 'outline',
                                                          onClick: onClearFilters,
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
            </div>
            <ServerPagination
                paginator={myClaims}
                pageName="claims_page"
                perPageParam="claims_per_page"
                itemLabel={t('staff.free.item_claims')}
            />
        </div>
    );
}
