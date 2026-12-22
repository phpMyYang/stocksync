import { useMemo, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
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
import { useConfirm } from '../../../components/ui/ConfirmationModal';

const REPORT_TYPES = [
    { value: 'pos', label: 'POS Sales & Remittance' },
    { value: 'inventory', label: 'Inventory Valuation' },
    { value: 'ledger', label: 'Stock Movement Ledger' },
    { value: 'requisitions', label: 'Department Requisitions' },
    { value: 'free_supplies', label: 'Free Student Supplies' },
];

export default function ReportsIndex({
    report = {},
    filters = {},
    schoolYears = [],
    branding = {},
    generatedAt = '',
}) {
    const [type, setType] = useState(filters.type || 'pos');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [schoolYearId, setSchoolYearId] = useState(filters.school_year_id || '');
    const confirm = useConfirm();

    const schoolYearOptions = useMemo(
        () => [
            { value: '', label: 'All School Years' },
            ...schoolYears.map((sy) => ({
                value: sy.id,
                label: sy.name,
                badge: sy.is_active ? 'Active' : '',
            })),
        ],
        [schoolYears]
    );

    const applyFilters = (e) => {
        e.preventDefault();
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
        type,
        date_from: dateFrom,
        date_to: dateTo,
        ...(schoolYearId ? { school_year_id: schoolYearId } : {}),
    }).toString();

    const selectedReportLabel =
        REPORT_TYPES.find((r) => r.value === type)?.label || report.title || type;

    const handleExportCsv = async () => {
        const ok = await confirm({
            title: 'Export Report to CSV?',
            message: 'Download a CSV file containing the current filtered report rows.',
            confirmLabel: 'Export CSV',
            tone: 'emerald',
            details: [
                { label: 'Report Type', value: selectedReportLabel },
                { label: 'Period', value: `${dateFrom || 'Start'} to ${dateTo || 'Latest'}` },
                { label: 'Rows', value: `${rows.length} row(s)` },
            ],
        });
        if (!ok) return;
        window.location.assign(`/head/reports/export-csv?${csvParams}`);
    };

    const handlePrintReport = async () => {
        const ok = await confirm({
            title: 'Print or Save Report as PDF?',
            message: 'Open the print dialog for the full report table.',
            confirmLabel: 'Print / Save PDF',
            tone: 'emerald',
            details: [
                { label: 'Report Type', value: selectedReportLabel },
                { label: 'Period', value: `${dateFrom || 'Start'} to ${dateTo || 'Latest'}` },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 80);
    };

    const summaryEntries = Object.entries(report.summary || {});
    const columns = report.columns || [];
    const rows = report.rows || [];

    const rowPagination = useClientPagination(
        rows,
        15,
        `${filters.type || ''}|${filters.date_from || ''}|${filters.date_to || ''}|${filters.school_year_id || ''}|${rows.length}`
    );

    return (
        <AppLayout title="Reports & Analytics Center">
            <form onSubmit={applyFilters} className="ss-card p-5 mb-6 space-y-4 print:hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div>
                        <FieldLabel icon={BarChart3} required>
                            Report Type
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable={false}
                            value={type}
                            onChange={setType}
                            options={REPORT_TYPES}
                            placeholder="Select report type..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Calendar}>School Year</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={schoolYearId}
                            onChange={setSchoolYearId}
                            options={schoolYearOptions}
                            placeholder="All School Years"
                            searchPlaceholder="Search school year..."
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

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                        type="submit"
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <BarChart3 className="h-3.5 w-3.5" />
                        Generate Report
                    </button>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            className="ss-btn border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                        >
                            <Download className="h-3.5 w-3.5" />
                            Export CSV
                        </button>
                        <button
                            type="button"
                            onClick={handlePrintReport}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <Printer className="h-3.5 w-3.5" />
                            Print / Save PDF
                        </button>
                    </div>
                </div>
            </form>

            <div className="ss-card overflow-hidden print:border-0">
                <div className="p-6 print:p-0">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-5">
                        <div className="flex items-center gap-3">
                            {branding.school_logo && (
                                <img
                                    src={`/storage/${branding.school_logo}`}
                                    alt={branding.school_name}
                                    className="h-12 w-12 rounded-lg object-cover border border-slate-200"
                                />
                            )}
                            <div>
                                <h2 className="text-lg font-extrabold text-slate-900">
                                    {branding.school_name || 'StockSync Academy'}
                                </h2>
                                <p className="text-xs font-semibold text-emerald-700">
                                    {report.title}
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
                                Period: <strong>{dateFrom}</strong> to <strong>{dateTo}</strong>
                            </div>
                            <div>Generated: {generatedAt}</div>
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

                    <div className="ss-table-wrap print:hidden">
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
                                        {row.map((cell, cIdx) => (
                                            <td key={cIdx}>{cell}</td>
                                        ))}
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
                                                title="No records found for this report period"
                                                description="Try widening the date range, switching the School Year filter, or selecting another report type."
                                                action={
                                                    schoolYearId || dateFrom || dateTo
                                                        ? {
                                                              label: 'Reset Date & Term Filters',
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

                    <div className="hidden print:block">
                        <table className="ss-table">
                            <thead>
                                <tr className="border-b-2 border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-2 text-center w-8">#</th>
                                    {columns.map((col) => (
                                        <th key={col} className="py-2 pr-3">
                                            {col}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row, rIdx) => (
                                    <tr key={rIdx} className="border-t border-slate-100">
                                        <td className="py-2 pr-2 text-center font-mono text-slate-500">
                                            {rIdx + 1}
                                        </td>
                                        {row.map((cell, cIdx) => (
                                            <td key={cIdx} className="py-2 pr-3 text-slate-700">
                                                {cell}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <ClientPagination
                    pagination={rowPagination}
                    perPageOptions={[15, 25, 50, 100]}
                    itemLabel="report rows"
                />
            </div>
        </AppLayout>
    );
}
