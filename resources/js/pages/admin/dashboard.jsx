import { useForm } from '@inertiajs/react';
import { MessageSquareWarning, ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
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
                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">MariaDB Status</p>
                    <p
                        className={`text-xl font-bold mt-1 ${db.connected ? 'text-emerald-700' : 'text-rose-600'}`}
                    >
                        {db.connected ? 'Connected' : 'Disconnected'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {db.size_mb ?? 0} MB · {db.table_count ?? 0} tables
                    </p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">Storage Usage</p>
                    <p className="text-xl font-bold text-slate-900 mt-1">
                        {storage.used_percent ?? 0}%
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {storage.used_gb ?? 0} GB / {storage.total_gb ?? 0} GB (
                        {storage.free_gb ?? 0} GB free)
                    </p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Users &amp; Sessions
                    </p>
                    <p className="text-xl font-bold text-slate-900 mt-1">
                        {users.active ?? 0} Active
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {users.total ?? 0} total · {users.active_sessions ?? 0} live sessions (30m)
                    </p>
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Queue &amp; Audit (24h)
                    </p>
                    <p className="text-xl font-bold text-slate-900 mt-1">
                        {queues.pending_jobs ?? 0} Pending
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {queues.failed_jobs ?? 0} failed · {health?.recent_audit_count ?? 0} audit
                        events
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                        Runtime Stack &amp; Active Term
                    </h2>
                    <dl className="grid grid-cols-2 gap-y-2.5 text-sm">
                        <dt className="text-slate-500">Environment</dt>
                        <dd className="font-semibold text-slate-900 uppercase">{env.app_env}</dd>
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

                <div className="rounded-xl bg-white border border-emerald-100 p-5">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-bold text-slate-900">
                            Maintenance Mode Switch
                        </h2>
                        <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                env.maintenance_mode
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                            }`}
                        >
                            {env.maintenance_mode ? 'MAINTENANCE ACTIVE' : 'SYSTEM LIVE'}
                        </span>
                    </div>

                    <form onSubmit={submitMaintenance} className="space-y-4">
                        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.enabled}
                                onChange={(e) => setData('enabled', e.target.checked)}
                                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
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

            <div className="rounded-xl bg-white border border-emerald-100 p-5">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                    Recent Critical / Error Log Entries
                </h2>
                {errors.length === 0 ? (
                    <p className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3.5 py-2.5">
                        No recent ERROR or CRITICAL entries found in laravel.log.
                    </p>
                ) : (
                    <ul className="space-y-2 font-mono text-xs text-rose-800">
                        {errors.map((line, idx) => (
                            <li
                                key={idx}
                                className="rounded-lg bg-rose-50 border border-rose-100 px-3 py-2 break-all"
                            >
                                {line}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </AppLayout>
    );
}
