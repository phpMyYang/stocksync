import { useRef, useState } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    Clock,
    Copy,
    Database,
    DatabaseBackup,
    KeyRound,
    Download,
    RotateCcw,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import FieldError from '../../../components/ui/FieldError';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';
import { formatDateTime } from '../../../lib/format';

export default function BackupsIndex({ backups = [] }) {
    const { t } = usePreferences();
    const pageErrors = usePage().props.errors || {};
    const [creating, setCreating] = useState(false);
    const [showUpload, setShowUpload] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState(null);
    const [confirmText, setConfirmText] = useState('');
    const [restorePassword, setRestorePassword] = useState('');
    const [restoring, setRestoring] = useState(false);
    const [copiedHash, setCopiedHash] = useState(null);

    const copySha256 = async (hash) => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(hash);
            } else {
                const ta = document.createElement('textarea');
                ta.value = hash;
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            setCopiedHash(hash);
            setTimeout(() => {
                setCopiedHash((curr) => (curr === hash ? null : curr));
            }, 2000);
        } catch {
            // Ignore clipboard permission errors
        }
    };
    const fileInputRef = useRef(null);
    const confirm = useConfirm();

    const uploadForm = useForm({
        backup_file: null,
    });

    const backupPagination = useClientPagination(backups, 10, String(backups.length));

    const downloadBackup = async (b) => {
        const ok = await confirm({
            title: t('admin.bak.confirm_dl_title'),
            message: t('admin.bak.confirm_dl_msg'),
            confirmLabel: t('admin.bak.download_action'),
            tone: 'amber',
            details: [
                { label: t('admin.bak.col_filename'), value: b.filename },
                { label: t('admin.bak.col_size'), value: `${b.size_kb} KB` },
                {
                    label: t('admin.bak.col_integrity'),
                    value: b.integrity_ok ? t('admin.bak.sha_verified') : t('admin.bak.unverified'),
                },
            ],
        });
        if (!ok) return;
        window.location.assign(`/admin/backups/${encodeURIComponent(b.filename)}/download`);
    };

    const createBackup = async () => {
        const ok = await confirm({
            title: t('admin.bak.confirm_create_title'),
            message: t('admin.bak.confirm_create_msg'),
            confirmLabel: t('admin.bak.confirm_create_btn'),
            tone: 'emerald',
        });
        if (!ok) return;
        setCreating(true);
        router.post(
            '/admin/backups',
            {},
            { preserveScroll: true, onFinish: () => setCreating(false) }
        );
    };

    const submitUpload = async (e) => {
        e.preventDefault();
        if (!uploadForm.data.backup_file) return;
        const ok = await confirm({
            title: t('admin.bak.confirm_upload_title'),
            message: t('admin.bak.confirm_upload_msg'),
            confirmLabel: t('admin.bak.upload_btn'),
            tone: 'blue',
            details: [
                { label: t('admin.bak.col_filename'), value: uploadForm.data.backup_file.name },
            ],
        });
        if (!ok) return;
        uploadForm.post('/admin/backups/upload', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                uploadForm.reset();
                if (fileInputRef.current) fileInputRef.current.value = '';
                setShowUpload(false);
            },
        });
    };

    const runRestore = async (e) => {
        e.preventDefault();
        if (!restoreTarget) return;
        const ok = await confirm({
            title: t('admin.bak.confirm_restore_title'),
            message: t('admin.bak.confirm_restore_msg'),
            confirmLabel: t('admin.bak.execute_btn'),
            tone: 'rose',
            details: [{ label: t('admin.bak.backup_file'), value: restoreTarget }],
        });
        if (!ok) return;
        setRestoring(true);
        router.post(
            `/admin/backups/${encodeURIComponent(restoreTarget)}/restore`,
            { confirm_text: confirmText, password: restorePassword },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRestoreTarget(null);
                    setConfirmText('');
                    setRestorePassword('');
                },
                onFinish: () => setRestoring(false),
            }
        );
    };

    const deleteBackup = async (filename) => {
        const ok = await confirm({
            title: t('admin.bak.confirm_del_title'),
            message: t('admin.bak.confirm_del_msg'),
            confirmLabel: t('admin.bak.delete_action'),
            tone: 'rose',
            details: [{ label: t('admin.bak.col_filename'), value: filename }],
        });
        if (!ok) return;
        router.delete(`/admin/backups/${encodeURIComponent(filename)}`, {
            preserveScroll: true,
        });
    };

    return (
        <AppLayout title="Database Backup & Restore (SHA-256 Verified)">
            <div className="ss-card p-5 mb-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                        <p className="text-sm text-slate-600">
                            {t('admin.bak.banner_prefix')}{' '}
                            <code className="font-mono text-xs">mariadb-dump</code>{' '}
                            {t('admin.bak.banner_suffix')}
                        </p>
                        <p className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                            <Clock className="h-3.5 w-3.5" />
                            {t('admin.bak.auto_backup_note')}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setShowUpload((prev) => !prev)}
                            className="ss-btn border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800"
                        >
                            <Upload className="h-3.5 w-3.5" />
                            {t('admin.bak.upload_btn')}
                        </button>
                        <button
                            type="button"
                            disabled={creating}
                            onClick={createBackup}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <DatabaseBackup className="h-3.5 w-3.5" />
                            {creating ? t('admin.bak.generating') : t('admin.bak.create_btn')}
                        </button>
                    </div>
                </div>

                {showUpload && (
                    <form
                        onSubmit={submitUpload}
                        className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3"
                    >
                        <div className="flex-1">
                            <FieldLabel icon={Upload} required size="xs">
                                {t('admin.bak.upload_label')}
                            </FieldLabel>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".sql,text/plain,application/sql"
                                required
                                onChange={(e) =>
                                    uploadForm.setData('backup_file', e.target.files?.[0] || null)
                                }
                                className="ss-file"
                            />
                            <p className="text-[11px] text-slate-500 mt-1">
                                {t('admin.bak.upload_hint')}
                            </p>
                            <FieldError message={uploadForm.errors.backup_file} />
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="submit"
                                disabled={uploadForm.processing}
                                className="ss-btn bg-blue-600 hover:bg-blue-700 text-white"
                            >
                                <Upload className="h-3.5 w-3.5" />
                                {uploadForm.processing
                                    ? t('admin.bak.uploading')
                                    : t('admin.bak.upload_btn')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowUpload(false)}
                                className="ss-btn border border-slate-200 bg-white text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('common.cancel')}
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {restoreTarget && (
                <form
                    onSubmit={runRestore}
                    className="rounded-xl bg-amber-50 border border-amber-300 p-5 mb-6 space-y-3"
                >
                    <h2 className="text-sm font-bold text-amber-900">
                        {t('admin.bak.restore_title')}{' '}
                        <span className="font-mono">{restoreTarget}</span>
                    </h2>
                    <p className="text-xs text-amber-800">
                        {t('admin.bak.restore_desc_prefix')} <strong>RESTORE</strong>{' '}
                        {t('admin.bak.restore_desc_suffix')}
                    </p>
                    <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                        <div className="w-full sm:w-60">
                            <FieldLabel
                                icon={AlertTriangle}
                                required
                                size="xs"
                                value={confirmText}
                                maxLength={7}
                            >
                                {t('admin.bak.type_restore_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={7}
                                value={confirmText}
                                onChange={(e) => setConfirmText(e.target.value)}
                                placeholder={t('admin.bak.type_restore_placeholder')}
                                className="ss-input border-amber-400 font-mono uppercase"
                            />
                            <FieldError message={pageErrors.confirm_text} />
                        </div>
                        <div className="w-full sm:w-64">
                            <FieldLabel icon={KeyRound} required size="xs">
                                {t('admin.audit.admin_password_label')}
                            </FieldLabel>
                            <input
                                type="password"
                                required
                                autoComplete="current-password"
                                value={restorePassword}
                                onChange={(e) => setRestorePassword(e.target.value)}
                                placeholder={t('admin.audit.admin_password_placeholder')}
                                className="ss-input border-amber-400"
                            />
                            <FieldError message={pageErrors.password} />
                        </div>
                        <button
                            type="submit"
                            disabled={restoring || confirmText !== 'RESTORE' || !restorePassword}
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {restoring ? t('admin.bak.restoring') : t('admin.bak.execute_btn')}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRestoreTarget(null);
                                setConfirmText('');
                                setRestorePassword('');
                            }}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('common.cancel')}
                        </button>
                    </div>
                </form>
            )}

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Database}
                    title={t('admin.bak.table_title')}
                    subtitle={t('admin.bak.table_sub')}
                    tone="blue"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[720px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('admin.bak.col_filename')}</th>
                                    <th>{t('admin.bak.col_size')}</th>
                                    <th>{t('admin.bak.col_created')}</th>
                                    <th>{t('admin.bak.col_integrity')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {backupPagination.paginatedItems.map((b, idx) => (
                                    <tr key={b.filename}>
                                        <td className="ss-td-num">
                                            {getRowOffset(backupPagination) + idx + 1}
                                        </td>
                                        <td className="py-3 pr-3">
                                            <div className="font-mono font-semibold text-slate-900">
                                                {b.filename}
                                            </div>
                                            <div className="mt-1 flex items-start gap-1.5 max-w-xl">
                                                <span className="font-mono text-[10px] leading-relaxed text-slate-400 break-all select-all">
                                                    SHA-256: {b.sha256}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => copySha256(b.sha256)}
                                                    title={
                                                        copiedHash === b.sha256
                                                            ? 'Copied!'
                                                            : 'Copy full SHA-256'
                                                    }
                                                    aria-label="Copy full SHA-256"
                                                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:text-emerald-600 transition cursor-pointer"
                                                >
                                                    {copiedHash === b.sha256 ? (
                                                        <Check className="h-3 w-3 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="h-3 w-3" />
                                                    )}
                                                </button>
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 ss-td-nowrap">{b.size_kb} KB</td>
                                        <td className="py-3 px-3 ss-td-nowrap text-slate-500">
                                            {formatDateTime(b.created_at, { seconds: true })}
                                        </td>
                                        <td className="py-3 px-3 ss-td-nowrap">
                                            <span
                                                className={`px-2 py-0.5 rounded-full font-semibold ${
                                                    b.integrity_ok
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-rose-100 text-rose-700'
                                                }`}
                                            >
                                                {b.integrity_ok
                                                    ? t('admin.bak.verified')
                                                    : t('admin.bak.checksum_error')}
                                            </span>
                                        </td>
                                        <td className="py-3 ss-sticky-action-td">
                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'download',
                                                        label: t('admin.bak.download_action'),
                                                        icon: Download,
                                                        tone: 'default',
                                                        onClick: () => downloadBackup(b),
                                                    },
                                                    {
                                                        key: 'restore',
                                                        label: t('admin.bak.restore_action'),
                                                        icon: RotateCcw,
                                                        tone: 'amber',
                                                        hidden: !b.integrity_ok,
                                                        onClick: () => setRestoreTarget(b.filename),
                                                    },
                                                    {
                                                        key: 'delete',
                                                        label: t('admin.bak.delete_action'),
                                                        icon: Trash2,
                                                        tone: 'rose',
                                                        onClick: () => deleteBackup(b.filename),
                                                    },
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                ))}
                                {backups.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="ss-td-empty">
                                            <EmptyState
                                                icon={Database}
                                                tone="blue"
                                                title={t('admin.bak.empty_title')}
                                                description={t('admin.bak.empty_desc')}
                                                action={{
                                                    label: creating
                                                        ? t('admin.bak.generating')
                                                        : t('admin.bak.create_btn'),
                                                    icon: DatabaseBackup,
                                                    variant: 'primary',
                                                    disabled: creating,
                                                    onClick: createBackup,
                                                }}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ClientPagination
                    pagination={backupPagination}
                    perPageOptions={[10, 15, 25, 50]}
                    itemLabel={t('admin.bak.item_label')}
                />
            </div>
        </AppLayout>
    );
}
