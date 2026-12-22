import { router, useForm } from '@inertiajs/react';
import { Download, FileSpreadsheet, RefreshCw, Upload } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StudentCsvImportCard({ schoolYearId, recentImports = [] }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const form = useForm({
        csv_file: null,
        school_year_id: schoolYearId || '',
    });

    const getBatchStatusLabel = (st) => {
        const key = `head.stu.csv_status_${st}`;
        const translated = t(key);
        return translated === key ? st : translated;
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!form.data.csv_file) return;
        const ok = await confirm({
            title: t('head.stu.csv_confirm_title'),
            message: t('head.stu.csv_confirm_msg'),
            confirmLabel: t('head.stu.csv_confirm_btn'),
            tone: 'emerald',
            details: [{ label: t('head.stu.csv_file_detail'), value: form.data.csv_file.name }],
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
            title: t('head.stu.csv_tpl_confirm_title'),
            message: t('head.stu.csv_tpl_confirm_msg'),
            confirmLabel: t('head.stu.csv_tpl_confirm_btn'),
            tone: 'emerald',
        });
        if (!ok) return;
        window.location.assign('/head/students/template');
    };

    const downloadErrorReport = async (batch) => {
        const ok = await confirm({
            title: t('head.stu.csv_err_confirm_title'),
            message: t('head.stu.csv_err_confirm_msg'),
            confirmLabel: t('head.stu.csv_error_btn'),
            tone: 'amber',
            details: [
                { label: t('head.stu.csv_batch_id'), value: batch.batch_id },
                {
                    label: t('head.stu.csv_skipped_rows'),
                    value: t('head.reports.rows_val', { count: batch.failed ?? 0 }),
                },
            ],
        });
        if (!ok) return;
        window.location.assign(
            `/head/students/error-report/${encodeURIComponent(batch.error_report)}`
        );
    };

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={FileSpreadsheet}
                title={t('head.stu.csv_title')}
                subtitle={t('head.stu.csv_sub')}
                tone="violet"
                action={
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={downloadTemplate}
                            className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                        >
                            <Download className="h-3.5 w-3.5" />
                            {t('head.stu.csv_template_btn')}
                        </button>
                        <button
                            type="button"
                            onClick={refreshStatus}
                            className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {t('head.stu.csv_refresh_btn')}
                        </button>
                    </div>
                }
            />

            <div className="ss-card-body space-y-4">
                <form onSubmit={submit} className="space-y-2">
                    <FieldLabel icon={FileSpreadsheet} required>
                        {t('head.stu.csv_file_label')}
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
                            {form.processing
                                ? t('head.stu.csv_uploading')
                                : t('head.stu.csv_submit_btn')}
                        </button>
                    </div>
                </form>
                {form.errors.csv_file && (
                    <p className="text-xs text-rose-600">{form.errors.csv_file}</p>
                )}

                {recentImports.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                        <p className="text-[11px] font-bold uppercase text-slate-400">
                            {t('head.stu.csv_recent')}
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
                                        {getBatchStatusLabel(batch.status)}
                                    </span>
                                    {batch.status === 'completed' && (
                                        <span className="ml-2 text-slate-600">
                                            {t('head.stu.csv_batch_stats', {
                                                inserted: batch.inserted ?? 0,
                                                failed: batch.failed ?? 0,
                                            })}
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
                                        {t('head.stu.csv_error_btn')}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
