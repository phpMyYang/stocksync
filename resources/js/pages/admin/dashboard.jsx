import { useForm } from '@inertiajs/react';
import EmptyState from '../../components/ui/EmptyState';
import {
    Activity,
    AlertOctagon,
    CheckCircle2,
    Cpu,
    Database,
    HardDrive,
    MessageSquareWarning,
    ShieldAlert,
    ShieldCheck,
    Users,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import { CardHeader, KpiCard } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/ConfirmationModal';

export default function AdminDashboard({ health }) {
    const confirm = useConfirm();
    const env = health?.environment || {};
    const db = health?.database || {};
    const storage = health?.storage || {};
    const users = health?.users || {};
    const queues = health?.queues || {};
    const sy = health?.active_school_year;
    const errors = health?.recent_errors || [];

    const { data, setData, post, processing } = useForm({
        enabled: !!env.maintenance_mode,
        message: env.maintenance_message || '',
    });

    const submitMaintenance = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: data.enabled ? 'Enable Maintenance Mode?' : 'Disable Maintenance Mode?',
            message: data.enabled
                ? 'Head, Staff, and Department Portal access will be locked immediately. Admin bypass stays active.'
                : 'Normal access for Head, Staff, and the Department Portal will resume immediately.',
            confirmLabel: data.enabled ? 'Lock System' : 'Go Live',
            tone: data.enabled ? 'amber' : 'emerald',
            details: [
                {
                    label: 'Target State',
                    value: data.enabled ? 'MAINTENANCE ACTIVE' : 'SYSTEM LIVE',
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
                    label="MariaDB Status"
                    value={db.connected ? 'Connected' : 'Disconnected'}
                    valueClassName="!text-xl"
                    subtitle={`${db.size_mb ?? 0} MB · ${db.table_count ?? 0} tables`}
                />
                <KpiCard
                    icon={HardDrive}
                    tone={Number(storage.used_percent ?? 0) >= 85 ? 'amber' : 'blue'}
                    label="Storage Usage"
                    value={`${storage.used_percent ?? 0}%`}
                    subtitle={`${storage.used_gb ?? 0} / ${storage.total_gb ?? 0} GB (${storage.free_gb ?? 0} GB free)`}
                />
                <KpiCard
                    icon={Users}
                    tone="violet"
                    label="Users & Sessions"
                    value={`${users.active ?? 0} Active`}
                    valueClassName="!text-xl"
                    subtitle={`${users.total ?? 0} total · ${users.active_sessions ?? 0} live (30m)`}
                />
                <KpiCard
                    icon={Activity}
                    tone={Number(queues.failed_jobs ?? 0) > 0 ? 'rose' : 'slate'}
                    label="Queue & Audit (24h)"
                    value={`${queues.pending_jobs ?? 0} Pending`}
                    valueClassName="!text-xl"
                    subtitle={`${queues.failed_jobs ?? 0} failed · ${health?.recent_audit_count ?? 0} audit events`}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Cpu}
                        title="Runtime Stack & Active Term"
                        subtitle="Live server environment and operational school year"
                        tone="emerald"
                    />
                    <div className="ss-card-body">
                        <dl className="grid grid-cols-2 gap-y-3 text-sm">
                            <dt className="text-slate-500">Environment</dt>
                            <dd className="font-semibold text-slate-900 uppercase">
                                {env.app_env}
                            </dd>
                            <dt className="text-slate-500">Laravel / PHP</dt>
                            <dd className="font-semibold text-slate-900">
                                v{env.laravel_version} / PHP {env.php_version}
                            </dd>
                            <dt className="text-slate-500">Database / Queue</dt>
                            <dd className="font-semibold text-slate-900">
                                {env.database_driver} / {env.queue_driver}
                            </dd>
                            <dt className="text-slate-500">Broadcast Driver</dt>
                            <dd className="font-semibold text-slate-900">{env.broadcast_driver}</dd>
                            <dt className="text-slate-500">Active School Year</dt>
                            <dd className="font-semibold text-emerald-700">
                                {sy?.name || 'Not configured'}
                            </dd>
                        </dl>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ShieldAlert}
                        title="Maintenance Mode Switch"
                        subtitle="Temporarily lock non-admin traffic during maintenance"
                        tone={env.maintenance_mode ? 'amber' : 'emerald'}
                        action={
                            <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                                    env.maintenance_mode
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800'
                                }`}
                            >
                                {env.maintenance_mode ? 'MAINTENANCE ACTIVE' : 'SYSTEM LIVE'}
                            </span>
                        }
                    />
                    <div className="ss-card-body">
                        <form onSubmit={submitMaintenance} className="space-y-4">
                            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.enabled}
                                    onChange={(e) => setData('enabled', e.target.checked)}
                                    className="ss-checkbox"
                                />
                                Lock Head, Staff &amp; Portal access (Admin bypass remains active)
                            </label>

                            <div>
                                <FieldLabel
                                    icon={MessageSquareWarning}
                                    value={data.message}
                                    maxLength={300}
                                >
                                    Maintenance Notice Message
                                </FieldLabel>
                                <textarea
                                    rows={2}
                                    maxLength={300}
                                    value={data.message}
                                    onChange={(e) => setData('message', e.target.value)}
                                    className="ss-textarea"
                                    placeholder="StockSync is undergoing scheduled maintenance..."
                                />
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
                                {processing ? 'Updating...' : 'Apply Maintenance State'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={AlertOctagon}
                    title="Recent Critical / Error Log Entries"
                    subtitle="Latest ERROR and CRITICAL lines scanned from laravel.log"
                    tone={errors.length > 0 ? 'rose' : 'emerald'}
                />
                <div className="ss-card-body">
                    {errors.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            tone="emerald"
                            compact
                            title="All Systems Clear"
                            description="No recent ERROR or CRITICAL entries were detected in laravel.log."
                        />
                    ) : (
                        <ul className="space-y-2 font-mono text-xs text-rose-800">
                            {errors.map((line, idx) => (
                                <li
                                    key={idx}
                                    className="rounded-xl bg-rose-50 border border-rose-100 px-3.5 py-2.5 break-all"
                                >
                                    {line}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
