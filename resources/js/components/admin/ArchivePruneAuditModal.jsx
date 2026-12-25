import { useEffect, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Archive, Lock, ShieldAlert, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { formatDate, formatNumber } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ArchivePruneAuditModal({ open, onClose, summary }) {
    const { t } = usePreferences();
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        confirmation: '',
        password: '',
    });

    useEffect(() => {
        if (!open) {
            reset();
            clearErrors();
            setShowPassword(false);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape' && !processing) onClose?.();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open, processing, onClose]);

    if (!open) return null;

    const expiredCount = Number(summary?.expired_count || 0);
    const retentionDays = Number(summary?.retention_days || 365);
    const cutoffDate = formatDate(summary?.cutoff_date, { fallback: '—' });
    const canSubmit =
        !processing &&
        expiredCount > 0 &&
        data.confirmation === 'ARCHIVE' &&
        data.password.length > 0;

    const submit = (e) => {
        e.preventDefault();
        post('/admin/audit-logs/archive-prune', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onClose?.();
            },
        });
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !processing) onClose?.();
            }}
        >
            <div className="w-full max-w-lg rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-[#0f1a15] shadow-2xl overflow-hidden">
                <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-emerald-900/50 bg-amber-50/70 dark:bg-amber-950/20">
                    <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                            <Archive className="h-5 w-5" />
                        </span>
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                {t('admin.audit.archive_modal_title')}
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                                {t('admin.audit.archive_modal_sub')}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <form onSubmit={submit} className="p-5 space-y-4">
                    <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-slate-50/70 dark:bg-[#0b1410] p-3 text-center">
                        <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                {t('admin.audit.retention_label')}
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                                {retentionDays}d
                            </div>
                        </div>
                        <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                {t('admin.audit.cutoff_label')}
                            </div>
                            <div className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 mt-1">
                                {cutoffDate}
                            </div>
                        </div>
                        <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                {t('admin.audit.expired_ready_label')}
                            </div>
                            <div
                                className={`text-sm font-bold mt-0.5 ${
                                    expiredCount > 0 ? 'text-amber-600' : 'text-emerald-600'
                                }`}
                            >
                                {formatNumber(expiredCount)}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/25 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                        <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                        <span>{t('admin.audit.archive_guard_notice')}</span>
                    </div>

                    <div>
                        <FieldLabel icon={Archive} required>
                            {t('admin.audit.type_archive_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={7}
                            autoComplete="off"
                            placeholder="ARCHIVE"
                            value={data.confirmation}
                            onChange={(e) => setData('confirmation', e.target.value)}
                            className="ss-input font-mono uppercase tracking-wider"
                        />
                        {errors.confirmation && (
                            <p className="text-xs text-rose-600 mt-1">{errors.confirmation}</p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={Lock} required>
                            {t('admin.audit.admin_password_label')}
                        </FieldLabel>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            placeholder={t('admin.audit.admin_password_placeholder')}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="ss-input"
                        />
                        {errors.password && (
                            <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                        )}
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showPassword}
                            onChange={(e) => setShowPassword(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {t('auth.show_password')}
                    </label>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-emerald-900/50">
                        <button
                            type="button"
                            disabled={processing}
                            onClick={onClose}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <Archive className="h-3.5 w-3.5" />
                            {processing
                                ? t('admin.audit.archiving_btn')
                                : t('admin.audit.archive_submit_btn')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
