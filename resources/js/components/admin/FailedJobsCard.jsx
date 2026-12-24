import { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Flame,
    RotateCcw,
    Trash2,
} from 'lucide-react';
import { CardHeader } from '../ui/Card';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import EmptyState from '../ui/EmptyState';
import ActionButtons from '../ui/ActionButtons';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';
import { formatDateTime } from '../../lib/format';

export default function FailedJobsCard({ jobs = [], totalFailed = 0 }) {
    const { locale, t } = usePreferences();
    const confirm = useConfirm();
    const [expandedUuid, setExpandedUuid] = useState(null);
    const jobsPagination = useClientPagination(jobs, 5, `${jobs.length}:${totalFailed}`);

    const retryOne = async (job) => {
        const ok = await confirm({
            title: t('admin.dash.confirm_retry_title'),
            message: t('admin.dash.confirm_retry_msg'),
            confirmLabel: t('admin.dash.failed_retry_one'),
            tone: 'emerald',
            details: [
                { label: 'Job', value: job.job_name },
                { label: 'Queue', value: job.queue },
            ],
        });
        if (!ok) return;
        router.post(
            `/admin/failed-jobs/${encodeURIComponent(job.uuid)}/retry`,
            {},
            { preserveScroll: true }
        );
    };

    const deleteOne = async (job) => {
        const ok = await confirm({
            title: t('admin.dash.confirm_del_job_title'),
            message: t('admin.dash.confirm_del_job_msg'),
            confirmLabel: t('admin.dash.failed_delete_one'),
            tone: 'rose',
            details: [
                { label: 'Job', value: job.job_name },
                { label: 'UUID', value: job.uuid },
            ],
        });
        if (!ok) return;
        router.delete(`/admin/failed-jobs/${encodeURIComponent(job.uuid)}`, {
            preserveScroll: true,
        });
    };

    const retryAll = async () => {
        const ok = await confirm({
            title: t('admin.dash.confirm_retry_all_title'),
            message: t('admin.dash.confirm_retry_all_msg', { count: totalFailed }),
            confirmLabel: t('admin.dash.failed_retry_all', { count: totalFailed }),
            tone: 'emerald',
        });
        if (!ok) return;
        router.post('/admin/failed-jobs/retry-all', {}, { preserveScroll: true });
    };

    const flushAll = async () => {
        const ok = await confirm({
            title: t('admin.dash.confirm_flush_title'),
            message: t('admin.dash.confirm_flush_msg', { count: totalFailed }),
            confirmLabel: t('admin.dash.failed_flush_all'),
            tone: 'rose',
        });
        if (!ok) return;
        router.post('/admin/failed-jobs/flush', {}, { preserveScroll: true });
    };

    return (
        <div className="ss-card overflow-hidden mb-6">
            <CardHeader
                icon={AlertTriangle}
                title={t('admin.dash.failed_title')}
                subtitle={t('admin.dash.failed_sub')}
                tone={totalFailed > 0 ? 'rose' : 'emerald'}
                action={
                    totalFailed > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={retryAll}
                                className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                {t('admin.dash.failed_retry_all', { count: totalFailed })}
                            </button>
                            <button
                                type="button"
                                onClick={flushAll}
                                className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                            >
                                <Flame className="h-3.5 w-3.5" />
                                {t('admin.dash.failed_flush_all')}
                            </button>
                        </div>
                    )
                }
            />

            <div className="ss-card-body">
                {jobs.length === 0 ? (
                    <EmptyState
                        icon={CheckCircle2}
                        tone="emerald"
                        compact
                        title={t('admin.dash.failed_empty_title')}
                        description={t('admin.dash.failed_empty_desc')}
                    />
                ) : (
                    <>
                        {totalFailed > jobs.length && (
                            <p className="mb-3 text-xs text-slate-500">
                                {locale === 'fil'
                                    ? `Ipinapakita ang pinakabagong ${jobs.length} sa ${totalFailed} na failed jobs. Gamitin ang Retry All o Flush All para sa lahat.`
                                    : `Showing latest ${jobs.length} of ${totalFailed} failed jobs. Use Retry All or Flush All to process the entire queue.`}
                            </p>
                        )}
                        <div className="space-y-3">
                            {jobsPagination.paginatedItems.map((job) => {
                                const isOpen = expandedUuid === job.uuid;
                                return (
                                    <div
                                        key={job.uuid}
                                        className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 space-y-2"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-mono text-xs font-bold text-slate-900 break-all">
                                                        {job.job_name}
                                                    </span>
                                                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-rose-800">
                                                        {job.queue}
                                                    </span>
                                                    <span className="font-mono text-[11px] text-slate-500">
                                                        {formatDateTime(job.failed_at, {
                                                            seconds: true,
                                                        })}
                                                    </span>
                                                </div>
                                                <p className="mt-1 font-mono text-xs text-rose-800 break-all">
                                                    {job.exception_preview}
                                                </p>
                                            </div>

                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'trace',
                                                        label: isOpen
                                                            ? t('admin.dash.failed_hide_trace')
                                                            : t('admin.dash.failed_show_trace'),
                                                        icon: isOpen ? ChevronUp : ChevronDown,
                                                        tone: 'default',
                                                        onClick: () =>
                                                            setExpandedUuid(
                                                                isOpen ? null : job.uuid
                                                            ),
                                                    },
                                                    {
                                                        key: 'retry',
                                                        label: t('admin.dash.failed_retry_one'),
                                                        icon: RotateCcw,
                                                        tone: 'emerald',
                                                        onClick: () => retryOne(job),
                                                    },
                                                    {
                                                        key: 'delete',
                                                        label: t('admin.dash.failed_delete_one'),
                                                        icon: Trash2,
                                                        tone: 'rose',
                                                        onClick: () => deleteOne(job),
                                                    },
                                                ]}
                                            />
                                        </div>

                                        {isOpen && (
                                            <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-slate-900 text-slate-100 p-3 text-[11px] font-mono whitespace-pre-wrap break-all">
                                                {job.exception_full}
                                            </pre>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-4 rounded-xl border border-emerald-100 dark:border-emerald-900/60 overflow-hidden">
                            <ClientPagination
                                pagination={jobsPagination}
                                perPageOptions={[5, 10, 25, 50]}
                                itemLabel={locale === 'fil' ? 'mga failed job' : 'failed jobs'}
                                compact
                            />
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
