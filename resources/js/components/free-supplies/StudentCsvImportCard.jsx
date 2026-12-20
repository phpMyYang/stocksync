import { router, useForm } from '@inertiajs/react';
import { FileSpreadsheet } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';

export default function StudentCsvImportCard({ schoolYearId, recentImports = [] }) {
    const form = useForm({
        csv_file: null,
        school_year_id: schoolYearId || '',
    });

    const submit = (e) => {
        e.preventDefault();
        if (!form.data.csv_file) return;
        form.transform((d) => ({ ...d, school_year_id: schoolYearId || d.school_year_id }));
        form.post('/head/students/import', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => form.reset('csv_file'),
        });
    };

    const refreshStatus = () => {
        router.reload({ only: ['students', 'recentImports', 'gradeLevels'] });
    };

    return (
        <div className="rounded-xl bg-white border border-emerald-100 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-base font-bold text-slate-900">Bulk CSV Import (Queued)</h2>
                    <p className="text-xs text-slate-500">
                        Processes in the background with duplicate LRN/Student ID detection and
                        error report export.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <a
                        href="/head/students/template"
                        className="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1.5"
                    >
                        Download CSV Template
                    </a>
                    <button
                        type="button"
                        onClick={refreshStatus}
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-1.5 cursor-pointer"
                    >
                        Refresh Status
                    </button>
                </div>
            </div>

            <form onSubmit={submit} className="space-y-2">
                <FieldLabel icon={FileSpreadsheet} required>
                    Student Roster CSV File
                </FieldLabel>
                <div className="flex flex-wrap items-center gap-3">
                    <input
                        type="file"
                        accept=".csv,text/csv"
                        required
                        onChange={(e) => form.setData('csv_file', e.target.files?.[0] || null)}
                        className="flex-1 min-w-[220px] text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-semibold file:text-emerald-700"
                    />
                    <button
                        type="submit"
                        disabled={form.processing || !form.data.csv_file}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {form.processing ? 'Uploading...' : 'Queue CSV Import'}
                    </button>
                </div>
            </form>
            {form.errors.csv_file && (
                <p className="text-xs text-rose-600">{form.errors.csv_file}</p>
            )}

            {recentImports.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] font-bold uppercase text-slate-400">
                        Recent Import Batches
                    </p>
                    {recentImports.map((batch) => (
                        <div
                            key={batch.batch_id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
                        >
                            <div>
                                <span className="font-mono font-semibold text-slate-800">
                                    {batch.batch_id}
                                </span>
                                <span
                                    className={`ml-2 uppercase text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                        batch.status === 'completed'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : batch.status === 'failed'
                                              ? 'bg-rose-100 text-rose-700'
                                              : 'bg-amber-100 text-amber-800'
                                    }`}
                                >
                                    {batch.status}
                                </span>
                                {batch.status === 'completed' && (
                                    <span className="ml-2 text-slate-600">
                                        {batch.inserted ?? 0} added · {batch.failed ?? 0} skipped
                                    </span>
                                )}
                                {batch.error && (
                                    <span className="ml-2 text-rose-600">{batch.error}</span>
                                )}
                            </div>

                            {batch.error_report && (
                                <a
                                    href={`/head/students/error-report/${encodeURIComponent(batch.error_report)}`}
                                    className="text-rose-700 font-semibold hover:underline"
                                >
                                    Download Error CSV
                                </a>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
