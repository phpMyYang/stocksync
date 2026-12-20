import { useState } from 'react';
import { router } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

export default function BackupsIndex({ backups = [] }) {
    const [creating, setCreating] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState(null);
    const [confirmText, setConfirmText] = useState('');
    const [restoring, setRestoring] = useState(false);

    const backupPagination = useClientPagination(backups, 10, String(backups.length));

    const createBackup = () => {
        setCreating(true);
        router.post(
            '/admin/backups',
            {},
            { preserveScroll: true, onFinish: () => setCreating(false) }
        );
    };

    const runRestore = (e) => {
        e.preventDefault();
        if (!restoreTarget) return;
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

    const deleteBackup = (filename) => {
        if (window.confirm(`Permanently delete backup file ${filename}?`)) {
            router.delete(`/admin/backups/${encodeURIComponent(filename)}`, {
                preserveScroll: true,
            });
        }
    };

    return (
        <AppLayout title="Database Backup & Restore (SHA-256 Verified)">
            <div className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-slate-600">
                    Snapshots are generated with{' '}
                    <code className="font-mono text-xs">mariadb-dump</code> and verified using
                    SHA-256 checksums before any restore is permitted.
                </p>
                <button
                    type="button"
                    disabled={creating}
                    onClick={createBackup}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                >
                    {creating ? 'Generating Dump...' : '+ Create Database Backup'}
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
                    <div className="flex flex-wrap items-end gap-2">
                        <div>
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
                                className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-mono"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={restoring || confirmText !== 'RESTORE'}
                            className="rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-xs font-semibold px-3.5 py-1.5 cursor-pointer"
                        >
                            {restoring ? 'Restoring...' : 'Execute Restore'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRestoreTarget(null);
                                setConfirmText('');
                            }}
                            className="rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold px-3 py-1.5 cursor-pointer"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 uppercase text-slate-500">
                                <th className="py-2.5 pr-3">Filename</th>
                                <th className="py-2.5 px-3">Size</th>
                                <th className="py-2.5 px-3">Created</th>
                                <th className="py-2.5 px-3">Integrity</th>
                                <th className="py-2.5 pl-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {backupPagination.paginatedItems.map((b) => (
                                <tr key={b.filename} className="border-t border-slate-100">
                                    <td className="py-3 pr-3">
                                        <div className="font-mono font-semibold text-slate-900">
                                            {b.filename}
                                        </div>
                                        <div className="font-mono text-[10px] text-slate-400 truncate max-w-xs">
                                            SHA-256: {b.sha256}
                                        </div>
                                    </td>
                                    <td className="py-3 px-3 whitespace-nowrap">{b.size_kb} KB</td>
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
                                    <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                                        <a
                                            href={`/admin/backups/${encodeURIComponent(b.filename)}/download`}
                                            className="inline-block rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700"
                                        >
                                            Download
                                        </a>
                                        {b.integrity_ok && (
                                            <button
                                                type="button"
                                                onClick={() => setRestoreTarget(b.filename)}
                                                className="rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 px-2.5 py-1.5 font-semibold text-amber-800 cursor-pointer"
                                            >
                                                Restore
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => deleteBackup(b.filename)}
                                            className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1.5 font-semibold text-rose-700 cursor-pointer"
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {backups.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        No backup files stored yet. Click &ldquo;Create Database
                                        Backup&rdquo; to take a snapshot.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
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
