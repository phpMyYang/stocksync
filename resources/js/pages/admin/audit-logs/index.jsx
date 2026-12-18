import { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppLayout from '../../../layouts/AppLayout';

export default function AuditLogsIndex({ logs, modules = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [moduleFilter, setModuleFilter] = useState(filters.module || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const firstRender = useRef(true);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }

        const timer = setTimeout(() => {
            router.get(
                '/admin/audit-logs',
                {
                    search: search || undefined,
                    module: moduleFilter || undefined,
                    date_from: dateFrom || undefined,
                    date_to: dateTo || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [search, moduleFilter, dateFrom, dateTo]);

    const rows = logs?.data || [];

    return (
        <AppLayout title="Immutable Audit Trail & System Logs">
            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search action, description, or IP..."
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <select
                        value={moduleFilter}
                        onChange={(e) => setModuleFilter(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                        <option value="">All Modules</option>
                        {modules.map((mod) => (
                            <option key={mod} value={mod}>
                                {mod}
                            </option>
                        ))}
                    </select>
                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                </div>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 p-5 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px] text-xs">
                    <thead>
                        <tr className="border-b border-slate-200 uppercase text-slate-500">
                            <th className="py-2.5 pr-3">Timestamp</th>
                            <th className="py-2.5 px-3">Actor</th>
                            <th className="py-2.5 px-3">Module / Action</th>
                            <th className="py-2.5 px-3">Description</th>
                            <th className="py-2.5 pl-3">IP</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((log) => (
                            <tr key={log.id} className="border-t border-slate-100 align-top">
                                <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                                    {String(log.created_at).replace('T', ' ').slice(0, 19)}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                    <div className="font-semibold text-slate-900">
                                        {log.user?.name || 'System'}
                                    </div>
                                    <div className="text-[11px] text-slate-400 uppercase">
                                        {log.user?.role || '-'}
                                    </div>
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                                        {log.module}
                                    </span>
                                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                                        {log.action}
                                    </div>
                                </td>
                                <td className="py-2.5 px-3 text-slate-700">{log.description}</td>
                                <td className="py-2.5 pl-3 font-mono text-slate-500">
                                    {log.ip_address || '-'}
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={5} className="py-6 text-center text-sm text-slate-500">
                                    No audit entries match the current filters.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {logs?.links?.length > 3 && (
                    <div className="mt-4 flex flex-wrap gap-1.5 justify-end">
                        {logs.links.map((link, idx) =>
                            link.url ? (
                                <Link
                                    key={idx}
                                    href={link.url}
                                    preserveState
                                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                                        link.active
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ) : (
                                <span
                                    key={idx}
                                    className="px-2.5 py-1 rounded text-xs text-slate-400 border border-slate-200"
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            )
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
