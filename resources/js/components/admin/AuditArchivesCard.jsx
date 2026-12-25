import { useState } from 'react';
import { Archive, Check, Copy, Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import { CardHeader } from '../ui/Card';
import ActionButtons from '../ui/ActionButtons';
import EmptyState from '../ui/EmptyState';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import { usePreferences } from '../../contexts/PreferencesContext';
import { formatDateTime } from '../../lib/format';

export default function AuditArchivesCard({ summary }) {
    const { t } = usePreferences();
    const [copiedHash, setCopiedHash] = useState(null);
    const archives = summary?.archives || [];
    const archivesPagination = useClientPagination(archives, 10);
    const rowOffset =
        (Number(archivesPagination.currentPage ?? archivesPagination.page ?? 1) - 1) *
        Number(archivesPagination.perPage ?? 10);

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
            // Ignore clipboard errors
        }
    };

    return (
        <div className="ss-card overflow-hidden mt-5">
            <CardHeader
                icon={Archive}
                title={t('admin.audit.archives_card_title')}
                subtitle={`${t('admin.audit.archives_card_sub')} · ${t('admin.audit.retention_label')}: ${summary?.retention_days || 365}d (min ${summary?.min_retention_days || 90}d)`}
                tone="amber"
            />
            <div className="ss-card-body">
                {archives.length === 0 ? (
                    <EmptyState
                        icon={Archive}
                        tone="amber"
                        compact
                        title={t('admin.audit.archives_empty_title')}
                        description={t('admin.audit.archives_empty_desc')}
                    />
                ) : (
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[760px]">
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
                                {archivesPagination.paginatedItems.map((item, idx) => {
                                    const verified = item.integrity === 'verified';
                                    return (
                                        <tr key={item.filename}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td>
                                                <div className="font-mono text-xs font-semibold text-slate-900">
                                                    {item.filename}
                                                </div>
                                                <div className="mt-1 flex items-start gap-1.5 max-w-xl">
                                                    <span className="font-mono text-[10px] leading-relaxed text-slate-400 break-all select-all">
                                                        SHA-256: {item.sha256}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => copySha256(item.sha256)}
                                                        title={
                                                            copiedHash === item.sha256
                                                                ? 'Copied!'
                                                                : 'Copy full SHA-256'
                                                        }
                                                        aria-label="Copy full SHA-256"
                                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-slate-500 hover:border-emerald-300 hover:text-emerald-600 transition cursor-pointer"
                                                    >
                                                        {copiedHash === item.sha256 ? (
                                                            <Check className="h-3 w-3 text-emerald-600" />
                                                        ) : (
                                                            <Copy className="h-3 w-3" />
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="whitespace-nowrap font-mono text-slate-600">
                                                {item.size_human}
                                            </td>
                                            <td className="ss-td-nowrap text-slate-500">
                                                {formatDateTime(item.created_at, { seconds: true })}
                                            </td>
                                            <td className="ss-td-nowrap">
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                        verified
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : 'bg-rose-50 text-rose-700'
                                                    }`}
                                                >
                                                    {verified ? (
                                                        <ShieldCheck className="h-3 w-3" />
                                                    ) : (
                                                        <ShieldAlert className="h-3 w-3" />
                                                    )}
                                                    {verified ? 'Verified' : 'Tampered'}
                                                </span>
                                            </td>
                                            <td className="ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'download',
                                                            label: t(
                                                                'admin.audit.download_archive'
                                                            ),
                                                            icon: Download,
                                                            tone: 'emerald',
                                                            disabled: !verified,
                                                            onClick: () =>
                                                                window.location.assign(
                                                                    `/admin/audit-logs/archives/${encodeURIComponent(item.filename)}/download`
                                                                ),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        <ClientPagination
                            pagination={archivesPagination}
                            perPageOptions={[5, 10, 25]}
                            compact
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
