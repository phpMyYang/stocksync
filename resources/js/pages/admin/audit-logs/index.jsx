import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import { CalendarCheck, CalendarDays, FileSearch, Filter, RotateCcw, Search } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import PremiumDatePicker from '../../../components/ui/PremiumDatePicker';

export default function AuditLogsIndex({ logs, modules = [], filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const [moduleFilter, setModuleFilter] = useState(filters.module || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const firstRender = useRef(true);

    const moduleOptions = useMemo(
        () => [
            { value: '', label: 'All Modules' },
            ...modules.map((mod) => ({ value: mod, label: mod })),
        ],
        [modules]
    );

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
    const rowOffset = getRowOffset(logs);

    return (
        <AppLayout title="Immutable Audit Trail & System Logs">
            <div className="ss-card p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>Search Audit Logs</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search action, description, or IP..."
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Filter}>Module Filter</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={moduleFilter}
                            onChange={setModuleFilter}
                            options={moduleOptions}
                            placeholder="All Modules"
                            searchPlaceholder="Search module..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={CalendarDays}>Date From</FieldLabel>
                        <PremiumDatePicker
                            value={dateFrom}
                            onChange={setDateFrom}
                            max={dateTo || ''}
                            placeholder="Select start date..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={CalendarCheck}>Date To</FieldLabel>
                        <PremiumDatePicker
                            value={dateTo}
                            onChange={setDateTo}
                            min={dateFrom || ''}
                            placeholder="Select end date..."
                        />
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[760px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Timestamp</th>
                                    <th>Actor</th>
                                    <th>Module / Action</th>
                                    <th>Description</th>
                                    <th>IP</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((log, idx) => (
                                    <tr key={log.id} className="align-top">
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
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
                                        <td className="py-2.5 px-3 text-slate-700">
                                            <p title={log.description} className="ss-cell-clamp">
                                                {log.description}
                                            </p>
                                        </td>
                                        <td className="py-2.5 pl-3 font-mono text-slate-500">
                                            {log.ip_address || '-'}
                                        </td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="ss-td-empty">
                                            <EmptyState
                                                icon={FileSearch}
                                                tone="violet"
                                                title={
                                                    search || moduleFilter || dateFrom || dateTo
                                                        ? 'No matching audit entries'
                                                        : 'No audit entries recorded yet'
                                                }
                                                description={
                                                    search || moduleFilter || dateFrom || dateTo
                                                        ? 'Try clearing or adjusting your search keywords, module filter, or date range.'
                                                        : 'System-wide security and operational actions will automatically appear here.'
                                                }
                                                action={
                                                    search || moduleFilter || dateFrom || dateTo
                                                        ? {
                                                              label: 'Reset Filters',
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  setModuleFilter('');
                                                                  setDateFrom('');
                                                                  setDateTo('');
                                                              },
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
                <ServerPagination paginator={logs} itemLabel="audit logs" />
            </div>
        </AppLayout>
    );
}
