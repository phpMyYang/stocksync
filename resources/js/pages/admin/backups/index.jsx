import { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Database,
    DatabaseBackup,
    Download,
    RotateCcw,
    Trash2,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function BackupsIndex({ backups = [] }) {
    const { t } = usePreferences();
    const [creating, setCreating] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState(null);
    const [confirmText, setConfirmText] = useState('');
    const [restoring, setRestoring] = useState(false);
    const confirm = useConfirm();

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
            { confirm_text: confirmText },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setRestoreTarget(null);
                    setConfirmText('');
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
            <div className="ss-card p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                    {t('admin.bak.banner_prefix')}{' '}
                    <code className="font-mono text-xs">mariadb-dump</code>{' '}
                    {t('admin.bak.banner_suffix')}
                </p>
                <button
                    type="button"
                    disabled={creating}
                    onClick={createBackup}
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                >
                    <DatabaseBackup className="h-3.5 w-3.5" />
                    {creating ? t('admin.bak.generating') : t('admin.bak.create_btn')}
                </button>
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
                        </div>
                        <button
                            type="submit"
                            disabled={restoring || confirmText !== 'RESTORE'}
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
                            }}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('pos.close.cancel')}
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
                                            <div className="font-mono text-[10px] text-slate-400 truncate max-w-xs">
                                                SHA-256: {b.sha256}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            {b.size_kb} KB
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                                            {b.created_at}
                                        </td>
                                        <td className="py-3 px-3 whitespace-nowrap">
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
