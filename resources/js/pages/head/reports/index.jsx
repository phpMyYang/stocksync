import { useState } from 'react';
import { router } from '@inertiajs/react';
import { BarChart3, Calendar, CalendarCheck, CalendarDays } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

const REPORT_TYPES = [
    { id: 'pos', label: 'POS Sales & Remittance' },
    { id: 'inventory', label: 'Inventory Valuation' },
    { id: 'ledger', label: 'Stock Movement Ledger' },
    { id: 'requisitions', label: 'Department Requisitions' },
    { id: 'free_supplies', label: 'Free Student Supplies' },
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
            <form
                onSubmit={applyFilters}
                className="rounded-xl bg-white border border-emerald-100 p-4 mb-6 space-y-3 print:hidden"
            >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <FieldLabel icon={BarChart3} required>
                            Report Type
                        </FieldLabel>
                        <select
                            required
                            value={type}
                            onChange={(e) => setType(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="" disabled>
                                Select report type...
                            </option>
                            {REPORT_TYPES.map((r) => (
                                <option key={r.id} value={r.id}>
                                    {r.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <FieldLabel icon={Calendar}>School Year</FieldLabel>
                        <select
                            value={schoolYearId}
                            onChange={(e) => setSchoolYearId(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="">All School Years</option>
                            {schoolYears.map((sy) => (
                                <option key={sy.id} value={sy.id}>
                                    {sy.name} {sy.is_active ? '(Active)' : ''}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <FieldLabel icon={CalendarDays}>Date From</FieldLabel>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={CalendarCheck}>Date To</FieldLabel>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                        type="submit"
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        Generate Report
                    </button>

                    <div className="flex flex-wrap gap-2">
                        <a
                            href={`/head/reports/export-csv?${csvParams}`}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-3.5 py-2"
                        >
                            Export CSV
                        </a>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 cursor-pointer"
                        >
                            Print / Save PDF
                        </button>
                    </div>
                </div>
            </form>

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden print:border-0">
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
                                    className="rounded-lg bg-slate-50 border border-slate-200 p-3"
                                >
                                    <p className="text-[11px] font-semibold uppercase text-slate-400">
                                        {label}
                                    </p>
                                    <p className="text-base font-extrabold font-mono text-slate-900 mt-0.5">
                                        {value}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="overflow-x-auto print:hidden">
                        <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                            <thead>
                                <tr className="border-b-2 border-slate-200 uppercase text-slate-500">
                                    {columns.map((col) => (
                                        <th key={col} className="py-2 pr-3">
                                            {col}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rowPagination.paginatedItems.map((row, rIdx) => (
                                    <tr key={rIdx} className="border-t border-slate-100">
                                        {row.map((cell, cIdx) => (
                                            <td key={cIdx} className="py-2 pr-3 text-slate-700">
                                                {cell}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={Math.max(1, columns.length)}
                                            className="py-6 text-center text-slate-500"
                                        >
                                            No records found for this report period.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="hidden print:block">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b-2 border-slate-200 uppercase text-slate-500">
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
