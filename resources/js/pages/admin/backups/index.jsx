import { useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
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
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function BackupsIndex({ backups = [] }) {
    const [creating, setCreating] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState(null);
    const [confirmText, setConfirmText] = useState('');
    const [restoring, setRestoring] = useState(false);
    const confirm = useConfirm();

    const backupPagination = useClientPagination(backups, 10, String(backups.length));

    const downloadBackup = async (b) => {
        const ok = await confirm({
            title: 'Download Database Backup File?',
            message: 'Download this MariaDB SQL snapshot to your local machine.',
            confirmLabel: 'Download Snapshot',
            tone: 'amber',
            details: [
                { label: 'Filename', value: b.filename },
                { label: 'Size', value: `${b.size_kb} KB` },
                { label: 'Integrity', value: b.integrity_ok ? 'SHA-256 Verified' : 'Unverified' },
            ],
        });
        if (!ok) return;
        window.location.assign(`/admin/backups/${encodeURIComponent(b.filename)}/download`);
    };

    const createBackup = async () => {
        const ok = await confirm({
            title: 'Create Database Backup Snapshot?',
            message: 'Generate a new SHA-256 verified MariaDB dump snapshot now?',
            confirmLabel: 'Create Backup',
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
            title: 'Execute Full Database Restore?',
            message:
                'WARNING: This will permanently overwrite the live MariaDB database with the selected backup.',
            confirmLabel: 'Execute Restore',
            tone: 'rose',
            details: [{ label: 'Backup File', value: restoreTarget }],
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
            title: 'Permanently Delete Backup File?',
            message: 'This snapshot and its checksum file will be permanently removed from disk.',
            confirmLabel: 'Delete Backup',
            tone: 'rose',
            details: [{ label: 'Filename', value: filename }],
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
                    Snapshots are generated with{' '}
                    <code className="font-mono text-xs">mariadb-dump</code> and verified using
                    SHA-256 checksums before any restore is permitted.
                </p>
                <button
                    type="button"
                    disabled={creating}
                    onClick={createBackup}
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                    <DatabaseBackup className="h-3.5 w-3.5" />
                    {creating ? 'Generating Dump...' : 'Create Database Backup'}
                </button>
            </div>

            {restoreTarget && (
                <form
                    onSubmit={runRestore}
                    className="rounded-xl bg-amber-50 border border-amber-300 p-5 mb-6 space-y-3"
                >
                    <h2 className="text-sm font-bold text-amber-900">
                        Confirm Database Restore: <span className="font-mono">{restoreTarget}</span>
                    </h2>
                    <p className="text-xs text-amber-800">
                        This will overwrite the current MariaDB database with the selected verified
                        snapshot. Type <strong>RESTORE</strong> to proceed.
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
                                Type RESTORE to Confirm
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={7}
                                value={confirmText}
                                onChange={(e) => setConfirmText(e.target.value)}
                                placeholder="Type RESTORE"
                                className="ss-input border-amber-400 font-mono uppercase"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={restoring || confirmText !== 'RESTORE'}
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {restoring ? 'Restoring...' : 'Execute Restore'}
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
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[720px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Filename</th>
                                    <th>Size</th>
                                    <th>Created</th>
                                    <th>Integrity</th>
                                    <th className="ss-sticky-action-th">Actions</th>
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
                                                    ? 'Verified'
                                                    : 'Checksum Missing/Mismatch'}
                                            </span>
                                        </td>
                                        <td className="py-3 ss-sticky-action-td">
                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'download',
                                                        label: 'Download Snapshot',
                                                        icon: Download,
                                                        tone: 'default',
                                                        onClick: () => downloadBackup(b),
                                                    },
                                                    {
                                                        key: 'restore',
                                                        label: 'Restore Database',
                                                        icon: RotateCcw,
                                                        tone: 'amber',
                                                        hidden: !b.integrity_ok,
                                                        onClick: () => setRestoreTarget(b.filename),
                                                    },
                                                    {
                                                        key: 'delete',
                                                        label: 'Delete Backup',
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
                                                title="No database backups stored yet"
                                                description="Create your first SHA-256 verified MariaDB snapshot so you can recover safely anytime."
                                                action={{
                                                    label: creating
                                                        ? 'Generating Dump...'
                                                        : 'Create Database Backup',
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
                    itemLabel="backups"
                />
            </div>
        </AppLayout>
    );
}
