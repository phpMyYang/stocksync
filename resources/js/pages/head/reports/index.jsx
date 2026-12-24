import { useMemo, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Calendar,
    CalendarCheck,
    CalendarDays,
    Download,
    Printer,
    RotateCcw,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import PremiumDatePicker from '../../../components/ui/PremiumDatePicker';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';
import PrintableReportSheet from '../../../components/analytics/PrintableReportSheet';

export default function ReportsIndex({
    report = {},
    filters = {},
    schoolYears = [],
    branding = {},
    generatedAt = '',
}) {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const [type, setType] = useState(filters.type || 'pos');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [schoolYearId, setSchoolYearId] = useState(filters.school_year_id || '');
    const confirm = useConfirm();

    const reportTypes = useMemo(
        () => [
            { value: 'pos', label: t('head.reports.type_pos') },
            { value: 'inventory', label: t('head.reports.type_inventory') },
            { value: 'ledger', label: t('head.reports.type_ledger') },
            { value: 'requisitions', label: t('head.reports.type_requisitions') },
            { value: 'free_supplies', label: t('head.reports.type_free_supplies') },
        ],
        [t]
    );

    const schoolYearOptions = useMemo(
        () => [
            { value: '', label: t('head.reports.all_sy') },
            ...schoolYears.map((sy) => ({
                value: sy.id,
                label: sy.name,
                badge: sy.is_active ? t('head.reports.active_badge') : '',
            })),
        ],
        [schoolYears, t]
    );

    const resolveReportLabel = (val) =>
        reportTypes.find((r) => r.value === val)?.label || report.title || val;

    const resolveSchoolYearLabel = (val) =>
        schoolYearOptions.find((sy) => sy.value === val)?.label || t('head.reports.all_sy');

    const activeType = filters.type || 'pos';
    const activeDateFrom = filters.date_from || '';
    const activeDateTo = filters.date_to || '';
    const activeSchoolYearId = filters.school_year_id || '';

    const activeReportLabel = resolveReportLabel(activeType);
    const activeSchoolYearLabel = resolveSchoolYearLabel(activeSchoolYearId);

    const applyFilters = async (e) => {
        e.preventDefault();

        const ok = await confirm({
            title: t('head.reports.generate_confirm_title'),
            message: t('head.reports.generate_confirm_msg'),
            confirmLabel: t('head.reports.generate_confirm_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.reports.type_label'), value: resolveReportLabel(type) },
                { label: t('head.reports.sy_label'), value: resolveSchoolYearLabel(schoolYearId) },
                {
                    label: t('head.reports.period_label').replace(':', ''),
                    value: `${dateFrom || t('head.reports.period_start')} ${t('head.reports.period_to')} ${dateTo || t('head.reports.period_latest')}`,
                },
            ],
        });
        if (!ok) return;

        router.get(
            '/head/reports',
            {
                type,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
                school_year_id: schoolYearId || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const csvParams = new URLSearchParams({
        type: activeType,
        date_from: activeDateFrom,
        date_to: activeDateTo,
        ...(activeSchoolYearId ? { school_year_id: activeSchoolYearId } : {}),
    }).toString();

    const summaryEntries = Object.entries(report.summary || {});
    const columns = report.columns || [];
    const rows = report.rows || [];

    const handleExportCsv = async () => {
        const ok = await confirm({
            title: t('head.reports.csv_confirm_title'),
            message: t('head.reports.csv_confirm_msg'),
            confirmLabel: t('head.reports.export_csv'),
            tone: 'emerald',
            details: [
                { label: t('head.reports.type_label'), value: activeReportLabel },
                { label: t('head.reports.sy_label'), value: activeSchoolYearLabel },
                {
                    label: t('head.reports.period_label').replace(':', ''),
                    value: `${activeDateFrom || t('head.reports.period_start')} ${t('head.reports.period_to')} ${activeDateTo || t('head.reports.period_latest')}`,
                },
                {
                    label: t('head.reports.rows_label'),
                    value: t('head.reports.rows_val', { count: rows.length }),
                },
            ],
        });
        if (!ok) return;
        window.location.assign(`/head/reports/export-csv?${csvParams}`);
    };

    const handlePrintReport = async () => {
        const ok = await confirm({
            title: t('head.reports.print_confirm_title'),
            message: t('head.reports.print_confirm_msg'),
            confirmLabel: t('head.reports.print_pdf'),
            tone: 'emerald',
            details: [
                { label: t('head.reports.type_label'), value: activeReportLabel },
                { label: t('head.reports.sy_label'), value: activeSchoolYearLabel },
                {
                    label: t('head.reports.period_label').replace(':', ''),
                    value: `${activeDateFrom || t('head.reports.period_start')} ${t('head.reports.period_to')} ${activeDateTo || t('head.reports.period_latest')}`,
                },
                {
                    label: t('head.reports.rows_label'),
                    value: t('head.reports.rows_val', { count: rows.length }),
                },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 100);
    };

    const rowPagination = useClientPagination(
        rows,
        15,
        `${activeType}|${activeDateFrom}|${activeDateTo}|${activeSchoolYearId}|${rows.length}`
    );

    return (
        <AppLayout title="Reports & Analytics Center">
            <style>{`
                @media print {
                    @page {
                        size: A4 landscape;
                        margin: 10mm 12mm;
                    }
                }
            `}</style>

            <form onSubmit={applyFilters} className="ss-card overflow-hidden mb-6 print:hidden">
                <CardHeader
                    icon={BarChart3}
                    title={t('head.reports.filters_title')}
                    subtitle={t('head.reports.filters_sub')}
                    tone="blue"
                />
                <div className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div>
                            <FieldLabel icon={BarChart3} required>
                                {t('head.reports.type_label')}
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable={false}
                                value={type}
                                onChange={setType}
                                options={reportTypes}
                                placeholder={t('head.reports.type_placeholder')}
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Calendar}>{t('head.reports.sy_label')}</FieldLabel>
                            <PremiumSelect
                                searchable
                                clearable
                                value={schoolYearId}
                                onChange={setSchoolYearId}
                                options={schoolYearOptions}
                                placeholder={t('head.reports.all_sy')}
                                searchPlaceholder={t('head.reports.sy_search')}
                            />
                        </div>
                        <div>
                            <FieldLabel icon={CalendarDays}>
                                {t('head.reports.date_from')}
                            </FieldLabel>
                            <PremiumDatePicker
                                value={dateFrom}
                                onChange={setDateFrom}
                                max={dateTo || ''}
                                placeholder={t('head.reports.date_from_placeholder')}
                            />
                        </div>
                        <div>
                            <FieldLabel icon={CalendarCheck}>
                                {t('head.reports.date_to')}
                            </FieldLabel>
                            <PremiumDatePicker
                                value={dateTo}
                                onChange={setDateTo}
                                min={dateFrom || ''}
                                placeholder={t('head.reports.date_to_placeholder')}
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                            type="submit"
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <BarChart3 className="h-3.5 w-3.5" />
                            {t('head.reports.generate_btn')}
                        </button>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={handleExportCsv}
                                className="ss-btn border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                            >
                                <Download className="h-3.5 w-3.5" />
                                {t('head.reports.export_csv')}
                            </button>
                            <button
                                type="button"
                                onClick={handlePrintReport}
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <Printer className="h-3.5 w-3.5" />
                                {t('head.reports.print_pdf')}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {/* Screen Preview Card */}
            <div className="ss-card overflow-hidden print:hidden">
                <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 mb-5">
                        <div className="flex items-center gap-3 min-w-0">
                            {branding.school_logo && (
                                <img
                                    src={`/storage/${branding.school_logo}`}
                                    alt={branding.school_name}
                                    className="h-12 w-12 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                            )}
                            <div className="min-w-0">
                                <h2 className="text-lg font-extrabold text-slate-900 truncate">
                                    {branding.school_name || 'StockSync Academy'}
                                </h2>
                                <p className="text-xs font-semibold text-emerald-700">
                                    {activeReportLabel}
                                </p>
                                {branding.receipt_header && (
                                    <p className="text-[11px] text-slate-400">
                                        {branding.receipt_header}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="text-right text-[11px] text-slate-500">
                            <div>
                                {t('head.reports.period_label')} <strong>{activeDateFrom}</strong>{' '}
                                {t('head.reports.period_to')} <strong>{activeDateTo}</strong>
                            </div>
                            <div>
                                {t('head.reports.generated_label')} {generatedAt}
                            </div>
                        </div>
                    </div>

                    {summaryEntries.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                            {summaryEntries.map(([label, value]) => (
                                <div
                                    key={label}
                                    className="min-w-0 rounded-xl bg-slate-50 border border-slate-200 p-3"
                                >
                                    <p
                                        title={label}
                                        className="text-[11px] font-semibold uppercase text-slate-400 truncate"
                                    >
                                        {label}
                                    </p>
                                    <p
                                        title={String(value)}
                                        className="text-base font-extrabold font-mono tabular-nums text-slate-900 mt-0.5 truncate"
                                    >
                                        {value}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[720px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    {columns.map((col) => (
                                        <th key={col}>{col}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rowPagination.paginatedItems.map((row, rIdx) => (
                                    <tr key={rIdx}>
                                        <td className="ss-td-num">
                                            {getRowOffset(rowPagination) + rIdx + 1}
                                        </td>
                                        {row.map((cell, cIdx) => {
                                            const colName = String(
                                                columns[cIdx] || ''
                                            ).toLowerCase();
                                            const isNoWrap =
                                                /(date|time|status|state|opened|closed|created|released|claimed|petsa|oras|estado)/.test(
                                                    colName
                                                );
                                            return (
                                                <td
                                                    key={cIdx}
                                                    className={
                                                        isNoWrap ? 'ss-td-nowrap' : undefined
                                                    }
                                                >
                                                    {cell}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={Math.max(1, columns.length) + 1}
                                            className="ss-td-empty"
                                        >
                                            <EmptyState
                                                icon={BarChart3}
                                                tone="blue"
                                                title={t('head.reports.empty_title')}
                                                description={t('head.reports.empty_desc')}
                                                action={
                                                    activeSchoolYearId ||
                                                    activeDateFrom ||
                                                    activeDateTo
                                                        ? {
                                                              label: t(
                                                                  'head.reports.reset_filters'
                                                              ),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSchoolYearId('');
                                                                  setDateFrom('');
                                                                  setDateTo('');
                                                                  router.get(
                                                                      '/head/reports',
                                                                      { type },
                                                                      {
                                                                          preserveState: true,
                                                                          replace: true,
                                                                      }
                                                                  );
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

                <ClientPagination
                    pagination={rowPagination}
                    perPageOptions={[15, 25, 50, 100]}
                    itemLabel={t('head.reports.item_rows')}
                />
            </div>

            {/* Dedicated Executive Print / Save PDF Layout */}
            <PrintableReportSheet
                branding={branding}
                reportLabel={activeReportLabel}
                schoolYearLabel={activeSchoolYearLabel}
                dateFrom={activeDateFrom}
                dateTo={activeDateTo}
                generatedAt={generatedAt}
                preparedBy={auth?.user?.name || ''}
                summaryEntries={summaryEntries}
                columns={columns}
                rows={rows}
            />
        </AppLayout>
    );
}
