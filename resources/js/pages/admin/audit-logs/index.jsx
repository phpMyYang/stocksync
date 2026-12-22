import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    CalendarCheck,
    CalendarDays,
    FileSearch,
    FileSpreadsheet,
    Filter,
    RotateCcw,
    Search,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import PremiumDatePicker from '../../../components/ui/PremiumDatePicker';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function AuditLogsIndex({ logs, modules = [], filters = {} }) {
    const { t } = usePreferences();
    const [search, setSearch] = useState(filters.search || '');
    const [moduleFilter, setModuleFilter] = useState(filters.module || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const firstRender = useRef(true);

    const moduleOptions = useMemo(
        () => [
            { value: '', label: t('admin.audit.all_modules') },
            ...modules.map((mod) => ({ value: mod, label: mod })),
        ],
        [modules, t]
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
    const hasFilters = Boolean(search || moduleFilter || dateFrom || dateTo);

    return (
        <AppLayout title="Immutable Audit Trail & System Logs">
            <div className="ss-card p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>{t('admin.audit.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('admin.audit.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Filter}>{t('admin.audit.module_filter')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={moduleFilter}
                            onChange={setModuleFilter}
                            options={moduleOptions}
                            placeholder={t('admin.audit.all_modules')}
                            searchPlaceholder={t('admin.audit.module_search')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={CalendarDays}>{t('head.reports.date_from')}</FieldLabel>
                        <PremiumDatePicker
                            value={dateFrom}
                            onChange={setDateFrom}
                            max={dateTo || ''}
                            placeholder={t('head.reports.date_from_placeholder')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={CalendarCheck}>{t('head.reports.date_to')}</FieldLabel>
                        <PremiumDatePicker
                            value={dateTo}
                            onChange={setDateTo}
                            min={dateFrom || ''}
                            placeholder={t('head.reports.date_to_placeholder')}
                        />
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={FileSpreadsheet}
                    title={t('admin.audit.table_title')}
                    subtitle={t('admin.audit.table_sub')}
                    tone="violet"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[760px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('admin.audit.col_timestamp')}</th>
                                    <th>{t('admin.audit.col_actor')}</th>
                                    <th>{t('admin.audit.col_module_action')}</th>
                                    <th>{t('admin.audit.col_desc')}</th>
                                    <th>{t('admin.audit.col_ip')}</th>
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
                                                {log.user?.name || t('head.led.system_actor')}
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
                                            <div title={log.description} className="ss-cell-clamp">
                                                {log.description}
                                            </div>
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
                                                    hasFilters
                                                        ? t('admin.audit.empty_match_title')
                                                        : t('admin.audit.empty_title')
                                                }
                                                description={
                                                    hasFilters
                                                        ? t('admin.audit.empty_match_desc')
                                                        : t('admin.audit.empty_desc')
                                                }
                                                action={
                                                    hasFilters
                                                        ? {
                                                              label: t('head.prod.reset_filters'),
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
                <ServerPagination paginator={logs} itemLabel={t('admin.audit.item_label')} />
            </div>
        </AppLayout>
    );
}
