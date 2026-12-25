import { Archive, Gift, Pause, Pencil, Play, Users } from 'lucide-react';
import ActionButtons from '../ui/ActionButtons';
import { CardHeader } from '../ui/Card';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function CampaignProgressCard({
    campaign,
    onEdit,
    onViewClaims,
    onToggle,
    onArchive,
}) {
    const { t } = usePreferences();
    const prog = campaign.progress || {};
    const gradeRows = prog.by_grade_section || [];
    const gradePagination = useClientPagination(gradeRows, 8);
    const gradeOffset =
        (Number(gradePagination.page || 1) - 1) * Number(gradePagination.perPage || 8);
    const targetGrade = `${campaign.target_grade_level || t('head.free.all_grades')}${
        campaign.target_section ? ` (${campaign.target_section})` : ''
    }`;

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={Gift}
                title={campaign.name}
                subtitle={t('head.free.target_line', {
                    sy: campaign.school_year || '-',
                    grade: targetGrade,
                })}
                tone={campaign.is_active ? 'emerald' : 'slate'}
                action={
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                                campaign.is_active
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-slate-200 text-slate-600'
                            }`}
                        >
                            {campaign.is_active ? t('head.cat.active') : t('head.free.paused')}
                        </span>
                        <ActionButtons
                            maxInline={2}
                            actions={[
                                {
                                    key: 'claims',
                                    label: 'Student Claims',
                                    icon: Users,
                                    tone: 'blue',
                                    onClick: () => onViewClaims?.(campaign),
                                },
                                {
                                    key: 'edit',
                                    label: 'Edit Campaign',
                                    icon: Pencil,
                                    tone: 'default',
                                    onClick: () => onEdit?.(campaign),
                                },
                                {
                                    key: 'toggle',
                                    label: campaign.is_active
                                        ? t('head.free.pause_btn')
                                        : t('head.free.resume_btn'),
                                    icon: campaign.is_active ? Pause : Play,
                                    tone: campaign.is_active ? 'amber' : 'emerald',
                                    onClick: () => onToggle(campaign),
                                },
                                {
                                    key: 'archive',
                                    label: t('head.free.archive_btn'),
                                    icon: Archive,
                                    tone: 'rose',
                                    onClick: () => onArchive(campaign),
                                },
                            ]}
                        />
                    </div>
                }
            />

            <div className="ss-card-body space-y-4">
                <div className="flex flex-wrap gap-2 text-xs">
                    {(campaign.items || []).map((item) => (
                        <span
                            key={item.id}
                            className="rounded-lg bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-emerald-900"
                        >
                            <strong>{item.quantity_per_student}×</strong> {item.name}{' '}
                            {t('head.free.stock_inline', { count: item.stock_quantity })}
                        </span>
                    ))}
                </div>

                <div>
                    <div className="flex justify-between gap-2 text-xs mb-1">
                        <span className="font-semibold text-slate-700">
                            {t('head.free.progress_summary', {
                                claimed: prog.claimed ?? 0,
                                partial: prog.partial ?? 0,
                                unclaimed: prog.unclaimed ?? 0,
                                eligible: prog.total_eligible ?? 0,
                            })}
                        </span>
                        <span className="font-mono font-bold text-emerald-700 shrink-0">
                            {prog.completion_rate ?? 0}%
                        </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                            className="h-full bg-emerald-600 transition-all"
                            style={{
                                width: `${Math.min(100, Number(prog.completion_rate || 0))}%`,
                            }}
                        />
                    </div>
                </div>

                {gradeRows.length > 0 && (
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[540px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('head.free.col_grade_section')}</th>
                                    <th className="text-right">{t('head.free.col_eligible')}</th>
                                    <th className="text-right text-emerald-700">
                                        {t('staff.free.col_claimed')}
                                    </th>
                                    <th className="text-right text-amber-700">
                                        {t('staff.free.status_partial')}
                                    </th>
                                    <th className="text-right">{t('head.free.col_unclaimed')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {gradePagination.paginatedItems.map((row, idx) => (
                                    <tr key={`${row.grade_level}-${row.section}-${idx}`}>
                                        <td className="ss-td-num">{gradeOffset + idx + 1}</td>
                                        <td className="font-medium text-slate-800">
                                            {row.grade_level} — {row.section}
                                        </td>
                                        <td className="py-1.5 px-2 text-right font-mono">
                                            {row.eligible}
                                        </td>
                                        <td className="py-1.5 px-2 text-right font-mono font-bold text-emerald-700">
                                            {row.claimed}
                                        </td>
                                        <td className="py-1.5 px-2 text-right font-mono text-amber-700">
                                            {row.partial}
                                        </td>
                                        <td className="py-1.5 pl-2 text-right font-mono text-slate-500">
                                            {row.unclaimed}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {gradeRows.length > 5 && (
                            <ClientPagination
                                pagination={gradePagination}
                                perPageOptions={[5, 8, 15, 25]}
                                compact
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
