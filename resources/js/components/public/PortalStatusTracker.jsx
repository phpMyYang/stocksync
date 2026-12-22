import { ClipboardList, Hash, RotateCcw, Search, SearchX } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import EmptyState from '../ui/EmptyState';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PortalStatusTracker({
    trackInput = '',
    onTrackInputChange,
    onLookup,
    onClearReference,
    onSwitchToRequest,
    trackedReference = '',
    trackedRequisition = null,
    statusBadgeMap = {},
}) {
    const { t } = usePreferences();

    const getStatusLabel = (status) => {
        const key = `portal.status_${status}`;
        const translated = t(key);
        return translated === key ? String(status).replaceAll('_', ' ') : translated;
    };

    return (
        <div className="max-w-2xl mx-auto space-y-5">
            <form onSubmit={onLookup} className="ss-card p-5 space-y-2">
                <FieldLabel icon={Hash} required>
                    {t('portal.tracker_ref_label')}
                </FieldLabel>
                <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                        type="text"
                        required
                        value={trackInput}
                        onChange={(e) => onTrackInputChange(e.target.value)}
                        placeholder={t('portal.tracker_ref_placeholder')}
                        className="ss-input flex-1 font-mono uppercase"
                    />
                    <button
                        type="submit"
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                    >
                        <Search className="h-3.5 w-3.5" />
                        {t('portal.tracker_btn')}
                    </button>
                </div>
            </form>

            {!trackedReference && !trackedRequisition && (
                <div className="ss-card p-6">
                    <EmptyState
                        icon={Search}
                        tone="blue"
                        title={t('portal.tracker_idle_title')}
                        description={t('portal.tracker_idle_desc')}
                        action={
                            onSwitchToRequest
                                ? {
                                      label: t('portal.tracker_new_btn'),
                                      icon: ClipboardList,
                                      variant: 'secondary',
                                      onClick: onSwitchToRequest,
                                  }
                                : null
                        }
                    />
                </div>
            )}

            {trackedReference && !trackedRequisition && (
                <div className="ss-card !border-rose-200 p-6">
                    <EmptyState
                        icon={SearchX}
                        tone="rose"
                        title={t('portal.tracker_not_found_title', { ref: trackedReference })}
                        description={t('portal.tracker_not_found_desc')}
                        action={
                            onClearReference
                                ? {
                                      label: t('portal.tracker_retry_btn'),
                                      icon: RotateCcw,
                                      variant: 'outline',
                                      onClick: onClearReference,
                                  }
                                : null
                        }
                    />
                </div>
            )}

            {trackedRequisition && (
                <div className="ss-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="min-w-0">
                            <p className="font-mono text-base font-extrabold text-slate-900">
                                {trackedRequisition.reference_number}
                            </p>
                            <p className="text-xs text-slate-500">
                                {trackedRequisition.department} · {t('portal.tracker_requested_by')}{' '}
                                {trackedRequisition.requester_name}
                            </p>
                        </div>
                        <span
                            className={`uppercase text-xs font-bold px-3 py-1 rounded-full shrink-0 ${
                                statusBadgeMap[trackedRequisition.status] ||
                                'bg-slate-100 text-slate-700'
                            }`}
                        >
                            {getStatusLabel(trackedRequisition.status)}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
                        <div>
                            {t('portal.tracker_submitted')}{' '}
                            <strong>{trackedRequisition.created_at}</strong>
                        </div>
                        <div>
                            {t('portal.tracker_reviewed')}{' '}
                            <strong>
                                {trackedRequisition.reviewed_at || t('portal.tracker_pending')}
                            </strong>
                        </div>
                        <div>
                            {t('portal.tracker_released')}{' '}
                            <strong>{trackedRequisition.released_at || '-'}</strong>
                        </div>
                    </div>

                    {trackedRequisition.review_remarks && (
                        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                            <strong>{t('portal.tracker_remarks')}</strong>{' '}
                            {trackedRequisition.review_remarks}
                        </div>
                    )}

                    <div className="ss-table-wrap">
                        <table className="ss-table">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('portal.tracker_col_item')}</th>
                                    <th className="text-right">{t('portal.tracker_col_req')}</th>
                                    <th className="text-right">{t('portal.tracker_col_app')}</th>
                                    <th className="text-right">{t('portal.tracker_col_rel')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {trackedRequisition.items.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td className="ss-td-num">{idx + 1}</td>
                                        <td className="font-medium text-slate-900">
                                            {item.name} ({item.unit})
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.requested_qty}
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.approved_qty ?? '-'}
                                        </td>
                                        <td className="text-right font-mono font-bold text-emerald-700">
                                            {item.released_qty}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
