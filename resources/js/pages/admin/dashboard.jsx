import { useForm } from '@inertiajs/react';
import {
    Activity,
    AlertOctagon,
    CalendarDays,
    CheckCircle2,
    Code2,
    Database,
    Globe,
    HardDrive,
    MessageSquareWarning,
    Radio,
    Server,
    ShieldAlert,
    ShieldCheck,
    Users,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import FieldError from '../../components/ui/FieldError';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import { ClientPagination } from '../../components/ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import EmptyState from '../../components/ui/EmptyState';
import SystemUtilitiesCard from '../../components/admin/SystemUtilitiesCard';
import FailedJobsCard from '../../components/admin/FailedJobsCard';
import { useConfirm } from '../../components/ui/ConfirmationModal';
import { formatCompactNumber, formatNumber } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function AdminDashboard({ health }) {
    const { locale, t } = usePreferences();
    const confirm = useConfirm();
    const env = health?.environment || {};
    const db = health?.database || {};
    const storage = health?.storage || {};
    const users = health?.users || {};
    const queues = health?.queues || {};
    const sy = health?.active_school_year;
    const errors = health?.recent_errors || [];
    const failedJobEntries = health?.failed_job_entries || [];
    const errorsPagination = useClientPagination(errors, 5, String(errors.length));

    const {
        data,
        setData,
        post,
        processing,
        errors: formErrors,
    } = useForm({
        enabled: !!env.maintenance_mode,
        message: env.maintenance_message || '',
        force_logout_non_admins: false,
    });

    const submitMaintenance = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: data.enabled
                ? t('admin.dash.maint_enable_title')
                : t('admin.dash.maint_disable_title'),
            message: data.enabled
                ? t('admin.dash.maint_enable_msg')
                : t('admin.dash.maint_disable_msg'),
            confirmLabel: data.enabled
                ? t('admin.dash.maint_lock_btn')
                : t('admin.dash.maint_live_btn'),
            tone: data.enabled ? 'amber' : 'emerald',
            details: [
                {
                    label: t('admin.dash.maint_target_state'),
                    value: data.enabled
                        ? t('admin.dash.maint_active_badge')
                        : t('admin.dash.maint_live_badge'),
                },
            ],
        });
        if (!ok) return;
        post('/admin/maintenance', { preserveScroll: true });
    };

    return (
        <AppLayout title="Admin System Health & Command Center">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <KpiCard
                    icon={Database}
                    tone={db.connected ? 'emerald' : 'rose'}
                    label={t('admin.dash.kpi_db')}
                    value={
                        db.connected
                            ? t('admin.dash.db_connected')
                            : t('admin.dash.db_disconnected')
                    }
                    subtitle={t('admin.dash.db_sub', {
                        size: db.size_mb ?? 0,
                        tables: db.table_count ?? 0,
                    })}
                />

                <KpiCard
                    icon={HardDrive}
                    tone={Number(storage.used_percent || 0) >= 85 ? 'amber' : 'blue'}
                    label={t('admin.dash.kpi_storage')}
                    value={`${storage.used_percent ?? 0}%`}
                    subtitle={t('admin.dash.storage_sub', {
                        used: storage.used_gb ?? 0,
                        total: storage.total_gb ?? 0,
                        free: storage.free_gb ?? 0,
                    })}
                />

                <KpiCard
                    icon={Users}
                    tone="emerald"
                    label={t('admin.dash.kpi_users')}
                    value={t('admin.dash.users_active', {
                        count: formatCompactNumber(users.active),
                    })}
                    fullValue={t('admin.dash.users_active', {
                        count: formatNumber(users.active),
                    })}
                    subtitle={t('admin.dash.users_sub', {
                        total: formatNumber(users.total),
                        sessions: formatNumber(users.active_sessions),
                    })}
                />

                <KpiCard
                    icon={Activity}
                    tone={Number(queues.failed_jobs || 0) > 0 ? 'rose' : 'violet'}
                    label={t('admin.dash.kpi_queue')}
                    value={t('admin.dash.queue_pending', {
                        count: formatCompactNumber(queues.pending_jobs),
                    })}
                    fullValue={t('admin.dash.queue_pending', {
                        count: formatNumber(queues.pending_jobs),
                    })}
                    subtitle={t('admin.dash.queue_sub', {
                        failed: formatNumber(queues.failed_jobs),
                        audits: formatNumber(health?.recent_audit_count),
                    })}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Server}
                        title={t('admin.dash.runtime_title')}
                        subtitle={t('admin.dash.runtime_sub')}
                        tone="blue"
                    />
                    <div className="ss-card-body">
                        <dl className="divide-y divide-slate-100 text-sm">
                            <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                                <dt className="inline-flex items-center gap-2 text-slate-500">
                                    <Globe className="h-4 w-4 text-blue-600 shrink-0" />
                                    <span>{t('admin.dash.env_label')}</span>
                                </dt>
                                <dd className="font-semibold text-slate-900 uppercase">
                                    {env.app_env}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                                <dt className="inline-flex items-center gap-2 text-slate-500">
                                    <Code2 className="h-4 w-4 text-violet-600 shrink-0" />
                                    <span>{t('admin.dash.stack_label')}</span>
                                </dt>
                                <dd className="font-semibold text-slate-900">
                                    v{env.laravel_version} / PHP {env.php_version}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                                <dt className="inline-flex items-center gap-2 text-slate-500">
                                    <Database className="h-4 w-4 text-emerald-600 shrink-0" />
                                    <span>{t('admin.dash.db_queue_label')}</span>
                                </dt>
                                <dd className="font-semibold text-slate-900">
                                    {env.database_driver} / {env.queue_driver}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                                <dt className="inline-flex items-center gap-2 text-slate-500">
                                    <Radio className="h-4 w-4 text-amber-600 shrink-0" />
                                    <span>{t('admin.dash.broadcast_label')}</span>
                                </dt>
                                <dd className="font-semibold text-slate-900">
                                    {env.broadcast_driver}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                                <dt className="inline-flex items-center gap-2 text-slate-500">
                                    <CalendarDays className="h-4 w-4 text-emerald-600 shrink-0" />
                                    <span>{t('admin.dash.active_sy_label')}</span>
                                </dt>
                                <dd className="font-semibold text-emerald-700">
                                    {sy?.name || t('admin.dash.not_configured')}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ShieldAlert}
                        title={t('admin.dash.maint_title')}
                        subtitle={t('admin.dash.maint_sub')}
                        tone={env.maintenance_mode ? 'amber' : 'emerald'}
                        action={
                            <span
                                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                    env.maintenance_mode
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                }`}
                            >
                                {env.maintenance_mode
                                    ? t('admin.dash.maint_active_badge')
                                    : t('admin.dash.maint_live_badge')}
                            </span>
                        }
                    />

                    <form onSubmit={submitMaintenance} className="ss-card-body space-y-4">
                        <div className="space-y-2">
                            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.enabled}
                                    onChange={(e) => setData('enabled', e.target.checked)}
                                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                                />
                                {t('admin.dash.maint_toggle')}
                            </label>
                            <FieldError message={formErrors.enabled} />

                            {data.enabled && (
                                <label className="flex items-center gap-2 text-xs font-medium text-amber-800 cursor-pointer pl-6">
                                    <input
                                        type="checkbox"
                                        checked={data.force_logout_non_admins}
                                        onChange={(e) =>
                                            setData('force_logout_non_admins', e.target.checked)
                                        }
                                        className="rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                                    />
                                    {t('admin.dash.maint_kick_toggle')}
                                </label>
                            )}
                        </div>

                        <div>
                            <FieldLabel
                                icon={MessageSquareWarning}
                                value={data.message}
                                maxLength={300}
                            >
                                {t('admin.dash.maint_notice_label')}
                            </FieldLabel>
                            <textarea
                                rows={2}
                                maxLength={300}
                                value={data.message}
                                onChange={(e) => setData('message', e.target.value)}
                                className="ss-textarea"
                                placeholder={t('admin.dash.maint_notice_placeholder')}
                            />
                            <FieldError message={formErrors.message} />
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className={`ss-btn text-white ${
                                data.enabled
                                    ? 'bg-amber-600 hover:bg-amber-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700'
                            }`}
                        >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {processing
                                ? t('admin.dash.maint_updating')
                                : t('admin.dash.maint_apply_btn')}
                        </button>
                    </form>
                </div>
            </div>

            <SystemUtilitiesCard
                activeSessions={Number(users.active_sessions || 0)}
                hasErrors={errors.length > 0}
            />

            <FailedJobsCard jobs={failedJobEntries} totalFailed={Number(queues.failed_jobs || 0)} />

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={AlertOctagon}
                    title={t('admin.dash.errors_title')}
                    subtitle={t('admin.dash.errors_sub')}
                    tone={errors.length > 0 ? 'rose' : 'emerald'}
                />
                <div className="ss-card-body">
                    {errors.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            tone="emerald"
                            compact
                            title={t('admin.dash.errors_empty_title')}
                            description={t('admin.dash.errors_empty_desc')}
                        />
                    ) : (
                        <>
                            <ul className="space-y-2 font-mono text-xs text-rose-800">
                                {errorsPagination.paginatedItems.map((line, idx) => (
                                    <li
                                        key={`${errorsPagination.currentPage}-${idx}`}
                                        className="rounded-lg bg-rose-50 border border-rose-100 px-3 py-2 break-all"
                                    >
                                        {line}
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-4 rounded-xl border border-emerald-100 dark:border-emerald-900/60 overflow-hidden">
                                <ClientPagination
                                    pagination={errorsPagination}
                                    perPageOptions={[5, 10, 25, 50]}
                                    itemLabel={locale === 'fil' ? 'mga error log' : 'error logs'}
                                    compact
                                />
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
