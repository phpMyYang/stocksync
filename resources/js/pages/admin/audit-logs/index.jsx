import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Archive,
    CalendarCheck,
    CalendarDays,
    Download,
    Eye,
    FileSearch,
    FileSpreadsheet,
    Filter,
    RotateCcw,
    Search,
    Shield,
    User,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import PremiumDatePicker from '../../../components/ui/PremiumDatePicker';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import AuditLogDetailModal from '../../../components/admin/AuditLogDetailModal';
import ArchivePruneAuditModal from '../../../components/admin/ArchivePruneAuditModal';
import AuditArchivesCard from '../../../components/admin/AuditArchivesCard';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { formatDateTime, formatNumber } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function AuditLogsIndex({
    logs,
    modules = [],
    actors = [],
    filters = {},
    archiveSummary = null,
}) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [search, setSearch] = useState(filters.search || '');
    const [moduleFilter, setModuleFilter] = useState(filters.module || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [actorFilter, setActorFilter] = useState(filters.actor || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [selectedLog, setSelectedLog] = useState(null);
    const [archiveModalOpen, setArchiveModalOpen] = useState(false);
    const firstRender = useRef(true);

    const moduleOptions = useMemo(
        () => [
            { value: '', label: t('admin.audit.all_modules') },
            ...modules.map((mod) => ({ value: mod, label: mod })),
        ],
        [modules, t]
    );

    const roleOptions = useMemo(
        () => [
            { value: '', label: t('admin.audit.all_roles') },
            { value: 'admin', label: t('role.admin') },
            { value: 'head', label: t('role.head') },
            { value: 'staff', label: t('role.staff') },
            { value: 'system', label: t('admin.audit.system_role') },
        ],
        [t]
    );

    const actorOptions = useMemo(
        () => [
            { value: '', label: t('admin.audit.all_actors') },
            ...actors.map((a) => ({
                value: a.id,
                label: `${a.name} (${a.role})`,
            })),
        ],
        [actors, t]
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
                    role: roleFilter || undefined,
                    actor: actorFilter || undefined,
                    date_from: dateFrom || undefined,
                    date_to: dateTo || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [search, moduleFilter, roleFilter, actorFilter, dateFrom, dateTo]);

    const exportCsvUrl = useMemo(() => {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (moduleFilter) params.set('module', moduleFilter);
        if (roleFilter) params.set('role', roleFilter);
        if (actorFilter) params.set('actor', actorFilter);
        if (dateFrom) params.set('date_from', dateFrom);
        if (dateTo) params.set('date_to', dateTo);
        const qs = params.toString();
        return qs ? `/admin/audit-logs/export-csv?${qs}` : '/admin/audit-logs/export-csv';
    }, [search, moduleFilter, roleFilter, actorFilter, dateFrom, dateTo]);

    const rows = logs?.data || [];
    const totalRows = logs?.total ?? rows.length;
    const rowOffset = getRowOffset(logs);
    const expiredCount = Number(archiveSummary?.expired_count || 0);
    const hasFilters = Boolean(
        search || moduleFilter || roleFilter || actorFilter || dateFrom || dateTo
    );

    const handleExportCsv = async () => {
        const details = [
            {
                label: t('admin.audit.export_records_detail'),
                value: formatNumber(totalRows),
            },
        ];

        if (moduleFilter) {
            details.push({ label: t('admin.audit.module_filter'), value: moduleFilter });
        }
        if (roleFilter) {
            const roleLabel = roleOptions.find((r) => r.value === roleFilter)?.label || roleFilter;
            details.push({ label: t('admin.audit.role_filter'), value: roleLabel });
        }
        if (dateFrom || dateTo) {
            details.push({
                label: t('head.reports.period_label').replace(':', ''),
                value: `${dateFrom || '—'} → ${dateTo || '—'}`,
            });
        }

        const ok = await confirm({
            title: t('admin.audit.confirm_export_title'),
            message: t('admin.audit.confirm_export_msg'),
            confirmLabel: t('admin.audit.confirm_export_btn'),
            tone: 'emerald',
            details,
        });
        if (!ok) return;

        window.location.assign(exportCsvUrl);
    };

    return (
        <AppLayout title="Immutable Audit Trail & System Logs">
            <div className="ss-card p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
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
                        <FieldLabel icon={Shield}>{t('admin.audit.role_filter')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            clearable
                            value={roleFilter}
                            onChange={setRoleFilter}
                            options={roleOptions}
                            placeholder={t('admin.audit.all_roles')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={User}>{t('admin.audit.actor_filter')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={actorFilter}
                            onChange={setActorFilter}
                            options={actorOptions}
                            placeholder={t('admin.audit.all_actors')}
                            searchPlaceholder={t('admin.audit.actor_search')}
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
                    action={
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                disabled={expiredCount === 0}
                                title={
                                    expiredCount === 0
                                        ? `No records older than ${archiveSummary?.retention_days || 365} days (cutoff: ${archiveSummary?.cutoff_date || '—'})`
                                        : `${formatNumber(expiredCount)} expired record(s) ready to archive & prune`
                                }
                                onClick={() => setArchiveModalOpen(true)}
                                className="ss-btn-sm border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800"
                            >
                                <Archive className="h-3.5 w-3.5" />
                                <span>{t('admin.audit.archive_prune_btn')}</span>
                                {expiredCount > 0 && (
                                    <span className="ml-0.5 rounded-full bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                                        {formatNumber(expiredCount)}
                                    </span>
                                )}
                            </button>
                            <button
                                type="button"
                                disabled={totalRows === 0}
                                onClick={handleExportCsv}
                                className="ss-btn-sm border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-800"
                            >
                                <Download className="h-3.5 w-3.5" />
                                {t('admin.audit.export_csv')}
                            </button>
                        </div>
                    }
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[880px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('admin.audit.col_timestamp')}</th>
                                    <th>{t('admin.audit.col_actor')}</th>
                                    <th>{t('admin.audit.col_module_action')}</th>
                                    <th>{t('admin.audit.col_desc')}</th>
                                    <th className="whitespace-nowrap">{t('admin.audit.col_ip')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((log, idx) => (
                                    <tr key={log.id} className="align-top">
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                        <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                                            {formatDateTime(log.created_at, { seconds: true })}
                                        </td>
                                        <td className="py-2.5 px-3 whitespace-nowrap">
                                            <div className="font-semibold text-slate-900">
                                                {log.user?.name || t('head.led.system_actor')}
                                            </div>
                                            <div className="text-[11px] text-slate-400 uppercase">
                                                {log.user?.role || 'system'}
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
                                        <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                                            {log.ip_address || '-'}
                                        </td>
                                        <td className="py-2.5 ss-sticky-action-td">
                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'inspect',
                                                        label: t('admin.audit.inspect_action'),
                                                        icon: Eye,
                                                        tone: 'default',
                                                        onClick: () => setSelectedLog(log),
                                                    },
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="ss-td-empty">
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
                                                                  setRoleFilter('');
                                                                  setActorFilter('');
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

            <AuditArchivesCard summary={archiveSummary} />

            <AuditLogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
            <ArchivePruneAuditModal
                open={archiveModalOpen}
                onClose={() => setArchiveModalOpen(false)}
                summary={archiveSummary}
            />
        </AppLayout>
    );
}
