import { router, useForm } from '@inertiajs/react';
import { Download, FileSpreadsheet, RefreshCw, Upload } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { useConfirm } from '../ui/ConfirmationModal';

export default function StudentCsvImportCard({ schoolYearId, recentImports = [] }) {
    const confirm = useConfirm();
    const form = useForm({
        csv_file: null,
        school_year_id: schoolYearId || '',
    });

    const submit = async (e) => {
        e.preventDefault();
        if (!form.data.csv_file) return;
        const ok = await confirm({
            title: 'Queue Bulk Student CSV Import?',
            message:
                'Rows will be processed in the background with duplicate Student ID/LRN checks.',
            confirmLabel: 'Start Import',
            tone: 'emerald',
            details: [{ label: 'CSV File', value: form.data.csv_file.name }],
        });
        if (!ok) return;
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

    const downloadTemplate = async () => {
        const ok = await confirm({
            title: 'Download Student CSV Template?',
            message: 'Download the formatted CSV template for bulk student roster imports.',
            confirmLabel: 'Download Template',
            tone: 'emerald',
        });
        if (!ok) return;
        window.location.assign('/head/students/template');
    };

    const downloadErrorReport = async (batch) => {
        const ok = await confirm({
            title: 'Download Import Error Report CSV?',
            message: 'Download the skipped rows and validation error details for this batch.',
            confirmLabel: 'Download Error CSV',
            tone: 'amber',
            details: [
                { label: 'Batch ID', value: batch.batch_id },
                { label: 'Skipped Rows', value: `${batch.failed ?? 0} row(s)` },
            ],
        });
        if (!ok) return;
        window.location.assign(
            `/head/students/error-report/${encodeURIComponent(batch.error_report)}`
        );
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
                    <button
                        type="button"
                        onClick={downloadTemplate}
                        className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                    >
                        <Download className="h-3.5 w-3.5" />
                        Download CSV Template
                    </button>
                    <button
                        type="button"
                        onClick={refreshStatus}
                        className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh Status
                    </button>
                </div>
            </div>

            <form onSubmit={submit} className="space-y-2">
                <FieldLabel icon={FileSpreadsheet} required>
                    Student Roster CSV File
                </FieldLabel>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                        type="file"
                        accept=".csv,text/csv"
                        required
                        onChange={(e) => form.setData('csv_file', e.target.files?.[0] || null)}
                        className="ss-file flex-1"
                    />
                    <button
                        type="submit"
                        disabled={form.processing || !form.data.csv_file}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                    >
                        <Upload className="h-3.5 w-3.5" />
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
                                <button
                                    type="button"
                                    onClick={() => downloadErrorReport(batch)}
                                    className="inline-flex items-center gap-1 text-rose-700 font-semibold hover:underline cursor-pointer"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    Download Error CSV
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
