import { Activity, X } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import { formatDateTime } from '../../lib/format';

export default function ActivityLogDetailModal({ log, onClose }) {
    const { t } = usePreferences();
    if (!log) return null;

    const details = Array.isArray(log.details) ? log.details : [];
    const actorName = log.user?.name || t('head.activity.portal_role');
    const actorRole = log.user?.role || 'portal';

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-3.5 border-b border-slate-100 bg-emerald-50/70 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                            <Activity className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 truncate">
                                {t('head.activity.modal_title')}
                            </h3>
                            <p className="text-[11px] font-mono text-slate-500 truncate">
                                {log.module} · {log.action}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-xl bg-slate-50 p-3">
                            <dt className="text-[11px] font-semibold uppercase text-slate-400">
                                {t('admin.audit.col_timestamp')}
                            </dt>
                            <dd className="mt-1 font-mono text-slate-900">
                                {formatDateTime(log.created_at, { seconds: true })}
                            </dd>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                            <dt className="text-[11px] font-semibold uppercase text-slate-400">
                                {t('admin.audit.col_actor')}
                            </dt>
                            <dd className="mt-1 font-semibold text-slate-900">
                                {actorName}{' '}
                                <span className="font-normal text-slate-500 uppercase">
                                    ({actorRole})
                                </span>
                            </dd>
                            {log.user?.email && (
                                <dd className="text-[11px] text-slate-500">{log.user.email}</dd>
                            )}
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                            <dt className="text-[11px] font-semibold uppercase text-slate-400">
                                {t('admin.audit.col_module_action')}
                            </dt>
                            <dd className="mt-1 font-semibold text-emerald-800">
                                {log.module}{' '}
                                <span className="font-mono font-normal text-slate-500">
                                    / {log.action}
                                </span>
                            </dd>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-3">
                            <dt className="text-[11px] font-semibold uppercase text-slate-400">
                                {t('head.activity.modal_record_type')}
                            </dt>
                            <dd className="mt-1 font-semibold text-slate-900">
                                {log.target_type || '—'}
                            </dd>
                        </div>
                    </dl>

                    <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-semibold uppercase text-slate-400">
                            {t('admin.audit.col_desc')}
                        </p>
                        <p className="mt-1 text-slate-800 leading-relaxed">{log.description}</p>
                    </div>

                    <div>
                        <p className="text-[11px] font-semibold uppercase text-slate-400 mb-2">
                            {t('head.activity.modal_details')}
                        </p>
                        {details.length > 0 ? (
                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {details.map((item, idx) => (
                                    <div
                                        key={`${item.label}-${idx}`}
                                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                                    >
                                        <dt className="text-[10px] font-semibold uppercase text-slate-400">
                                            {item.label}
                                        </dt>
                                        <dd className="mt-0.5 font-medium text-slate-800 break-words">
                                            {item.value}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        ) : (
                            <p className="text-slate-500 italic">
                                {t('head.activity.modal_no_details')}
                            </p>
                        )}
                    </div>
                </div>

                <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end">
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
