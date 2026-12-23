import { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Eraser,
    LogOut,
    RefreshCw,
    RotateCcw,
    Trash2,
    Wrench,
} from 'lucide-react';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function AdminSystemToolsCard({ failedJobs = [] }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [busyAction, setBusyAction] = useState(null);
    const [expandedUuid, setExpandedUuid] = useState(null);

    const runAction = (key, method, url) => {
        setBusyAction(key);
        router[method](
            url,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusyAction(null),
            }
        );
    };

    const handleClearCache = async () => {
        const ok = await confirm({
            title: t('admin.dash.confirm_clear_cache_title'),
            message: t('admin.dash.confirm_clear_cache_msg'),
            confirmLabel: t('admin.dash.clear_cache_btn'),
            tone: 'amber',
        });
        if (!ok) return;
        runAction('cache', 'post', '/admin/cache/clear');
    };

    const handleKickSessions = async () => {
        const ok = await confirm({
            title: t('admin.dash.confirm_kick_title'),
            message: t('admin.dash.confirm_kick_msg'),
            confirmLabel: t('admin.dash.kick_sessions_btn'),
            tone: 'rose',
        });
        if (!ok) return;
        runAction('kick', 'post', '/admin/sessions/revoke-non-admins');
    };

    const handleRetryAll = async () => {
        const ok = await confirm({
            title: t('admin.dash.confirm_retry_all_title'),
            message: t('admin.dash.confirm_retry_all_msg', { count: failedJobs.length }),
            confirmLabel: t('admin.dash.retry_all_btn', { count: failedJobs.length }),
            tone: 'emerald',
        });
        if (!ok) return;
        runAction('retry_all', 'post', '/admin/failed-jobs/retry-all');
    };

    const handleFlushAll = async () => {
        const ok = await confirm({
            title: t('admin.dash.confirm_flush_title'),
            message: t('admin.dash.confirm_flush_msg', { count: failedJobs.length }),
            confirmLabel: t('admin.dash.flush_all_btn'),
            tone: 'rose',
        });
        if (!ok) return;
        runAction('flush', 'post', '/admin/failed-jobs/flush');
    };

    const handleForgetOne = async (job) => {
        const ok = await confirm({
            title: t('admin.dash.confirm_forget_title'),
            message: t('admin.dash.confirm_forget_msg'),
            confirmLabel: t('admin.dash.forget_btn'),
            tone: 'rose',
            details: [{ label: 'Job', value: job.job_name }],
        });
        if (!ok) return;
        runAction(
            `forget:${job.uuid}`,
            'delete',
            `/admin/failed-jobs/${encodeURIComponent(job.uuid)}`
        );
    };

    return (
        <div className="space-y-6 mb-6">
            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Wrench}
                    title={t('admin.dash.tools_title')}
                    subtitle={t('admin.dash.tools_sub')}
                    tone="slate"
                />
                <div className="ss-card-body grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-bold text-slate-900">
                                {t('admin.dash.clear_cache_btn')}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {t('admin.dash.clear_cache_desc')}
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={handleClearCache}
                            className="ss-btn-sm border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 shrink-0"
                        >
                            <Eraser className="h-3.5 w-3.5" />
                            {t('admin.dash.clear_cache_btn')}
                        </button>
                    </div>

                    <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <p className="text-sm font-bold text-slate-900">
                                {t('admin.dash.kick_sessions_btn')}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {t('admin.dash.kick_sessions_desc')}
                            </p>
                        </div>
                        <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={handleKickSessions}
                            className="ss-btn-sm bg-rose-600 hover:bg-rose-700 text-white shrink-0"
                        >
                            <LogOut className="h-3.5 w-3.5" />
                            {t('admin.dash.kick_sessions_btn')}
                        </button>
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={AlertTriangle}
                    title={t('admin.dash.failed_title')}
                    subtitle={t('admin.dash.failed_sub')}
                    tone={failedJobs.length > 0 ? 'rose' : 'emerald'}
                    action={
                        failedJobs.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    type="button"
                                    disabled={busyAction !== null}
                                    onClick={handleRetryAll}
                                    className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    {t('admin.dash.retry_all_btn', { count: failedJobs.length })}
                                </button>
                                <button
                                    type="button"
                                    disabled={busyAction !== null}
                                    onClick={handleFlushAll}
                                    className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    {t('admin.dash.flush_all_btn')}
                                </button>
                            </div>
                        )
                    }
                />
                <div className="ss-card-body">
                    {failedJobs.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            tone="emerald"
                            compact
                            title={t('admin.dash.failed_empty_title')}
                            description={t('admin.dash.failed_empty_desc')}
                        />
                    ) : (
                        <div className="space-y-3">
                            {failedJobs.map((job) => {
                                const isExpanded = expandedUuid === job.uuid;
                                return (
                                    <div
                                        key={job.uuid}
                                        className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 space-y-2"
                                    >
                                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono text-xs font-bold text-slate-900 break-all">
                                                        {job.job_name}
                                                    </span>
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-mono font-semibold text-slate-600">
                                                        {job.queue}
                                                    </span>
                                                    <span className="text-[11px] font-mono text-slate-400">
                                                        {job.failed_at}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-rose-800 mt-1 break-words">
                                                    {job.error_summary}
                                                </p>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedUuid(
                                                            isExpanded ? null : job.uuid
                                                        )
                                                    }
                                                    className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                                >
                                                    {isExpanded ? (
                                                        <ChevronUp className="h-3.5 w-3.5" />
                                                    ) : (
                                                        <ChevronDown className="h-3.5 w-3.5" />
                                                    )}
                                                    {isExpanded
                                                        ? t('admin.dash.hide_trace')
                                                        : t('admin.dash.show_trace')}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyAction !== null}
                                                    onClick={() =>
                                                        runAction(
                                                            `retry:${job.uuid}`,
                                                            'post',
                                                            `/admin/failed-jobs/${encodeURIComponent(job.uuid)}/retry`
                                                        )
                                                    }
                                                    className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                                                >
                                                    <RefreshCw className="h-3.5 w-3.5" />
                                                    {t('admin.dash.retry_btn')}
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={busyAction !== null}
                                                    onClick={() => handleForgetOne(job)}
                                                    className="ss-btn-sm border border-rose-200 bg-white hover:bg-rose-50 text-rose-700"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    {t('admin.dash.forget_btn')}
                                                </button>
                                            </div>
                                        </div>

                                        {isExpanded && (
                                            <pre className="mt-2 rounded-lg bg-slate-900 text-slate-100 p-3 text-[11px] font-mono overflow-x-auto max-h-56 whitespace-pre-wrap break-all">
                                                {job.exception}
                                            </pre>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
