import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Loader2, RotateCcw, Search, Users, X } from 'lucide-react';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import { triggerInlineSync } from '../../hooks/use-navigation-loading';
import EmptyState from '../ui/EmptyState';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function CampaignClaimsModal({ campaign, onClose }) {
    const { t, locale } = usePreferences();
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [reloadTick, setReloadTick] = useState(0);
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    useEffect(() => {
        if (!campaign?.id) return undefined;
        let cancelled = false;
        setLoading(true);
        setLoadError('');
        setSearch('');
        setStatusFilter('all');

        fetch(`/head/free-supplies/${campaign.id}/claims`, {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        })
            .then(async (r) => {
                if (r.status === 401) {
                    window.location.replace('/login');
                    return null;
                }
                if (!r.ok) {
                    throw new Error(r.status === 429 ? 'rate_limit' : 'request_failed');
                }
                return r.json();
            })
            .then((json) => {
                if (!cancelled && json) setRows(json.rows || []);
            })
            .catch((err) => {
                if (!cancelled) {
                    setRows([]);
                    setLoadError(
                        err?.message === 'rate_limit'
                            ? 'Too many requests. Please wait a moment and try again.'
                            : 'Unable to load student claim records. Please try again.'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [campaign?.id, reloadTick]);

    const handleSearchChange = (value) => {
        setSearch(value);
        triggerInlineSync('Syncing inventory data...', 320);
    };

    const handleStatusChange = (nextStatus) => {
        if (nextStatus === statusFilter) return;
        setStatusFilter(nextStatus);
        triggerInlineSync('Syncing inventory data...', 320);
    };

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows.filter((r) => {
            if (statusFilter !== 'all' && r.status !== statusFilter) return false;
            if (!q) return true;
            return `${r.student_number} ${r.lrn || ''} ${r.full_name} ${r.grade_level} ${r.strand || ''} ${r.section}`
                .toLowerCase()
                .includes(q);
        });
    }, [rows, search, statusFilter]);

    const pagination = useClientPagination(
        filtered,
        10,
        `${search}|${statusFilter}|${rows.length}`
    );

    if (!campaign) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
        >
            <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-[#0f1a15] shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-emerald-900/50">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {campaign.name} —{' '}
                            {locale === 'fil'
                                ? 'Listahan ng Estudyante'
                                : 'Student Claim Breakdown'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {rows.length}{' '}
                            {locale === 'fil' ? 'kwalipikadong estudyante' : 'eligible students'}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="p-4 border-b border-slate-100 dark:border-emerald-900/50 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder={
                                locale === 'fil'
                                    ? 'Hanapin ang Student #, LRN, pangalan, strand, o seksyon...'
                                    : 'Search Student #, LRN, name, strand, or section...'
                            }
                            className="ss-input-sm w-full pl-8"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {['all', 'claimed', 'partial', 'unclaimed'].map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => handleStatusChange(st)}
                                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                                    statusFilter === st
                                        ? 'bg-emerald-600 text-white'
                                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {st}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex-1 overflow-auto p-4">
                    {loading ? (
                        <div className="py-12 flex items-center justify-center gap-2 text-xs text-slate-500">
                            <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                            <span>Loading student claim records...</span>
                        </div>
                    ) : loadError ? (
                        <EmptyState
                            icon={AlertTriangle}
                            tone="rose"
                            compact
                            title={
                                locale === 'fil'
                                    ? 'Hindi ma-load ang mga tala'
                                    : 'Failed to load records'
                            }
                            description={loadError}
                            action={{
                                label: locale === 'fil' ? 'Subukan Muli' : 'Retry',
                                icon: RotateCcw,
                                variant: 'outline',
                                onClick: () => setReloadTick((n) => n + 1),
                            }}
                        />
                    ) : filtered.length === 0 ? (
                        <EmptyState
                            icon={Users}
                            tone="slate"
                            compact
                            title={
                                locale === 'fil'
                                    ? 'Walang tugmang estudyante'
                                    : 'No matching students'
                            }
                            description={
                                locale === 'fil'
                                    ? 'Subukang palitan ang filter o search keyword.'
                                    : 'Try adjusting the status filter or search keyword.'
                            }
                        />
                    ) : (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[780px]">
                                <thead>
                                    <tr>
                                        <th>Student Number</th>
                                        <th>LRN</th>
                                        <th>{t('head.stu.col_fullname')}</th>
                                        <th>Grade &amp; Section</th>
                                        <th>Status</th>
                                        <th>Claim # / Released</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paginatedItems.map((r) => (
                                        <tr key={r.student_id}>
                                            <td className="font-mono text-xs font-semibold text-slate-900 ss-td-wide whitespace-nowrap break-normal">
                                                {r.student_number}
                                            </td>
                                            <td className="font-mono text-xs text-slate-600 ss-td-wide whitespace-nowrap break-normal">
                                                {r.lrn || <span className="text-slate-400">—</span>}
                                            </td>
                                            <td className="font-medium text-slate-900">
                                                {r.full_name}
                                            </td>
                                            <td className="text-xs text-slate-600 ss-td-wide whitespace-nowrap break-normal">
                                                <span>
                                                    {r.grade_level} — {r.section}
                                                </span>
                                                {r.strand && (
                                                    <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200/80 text-[10px] font-semibold text-blue-800">
                                                        {r.strand}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="ss-td-wide whitespace-nowrap break-normal">
                                                <span
                                                    className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase whitespace-nowrap ${
                                                        r.status === 'claimed'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : r.status === 'partial'
                                                              ? 'bg-amber-100 text-amber-800'
                                                              : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {r.status}
                                                </span>
                                            </td>
                                            <td className="text-xs text-slate-500 ss-td-wide whitespace-nowrap break-normal">
                                                {r.claim_number ? (
                                                    <div>
                                                        <span className="font-mono font-semibold text-slate-700">
                                                            {r.claim_number}
                                                        </span>
                                                        {r.claimed_at && (
                                                            <div className="text-[10px] text-slate-400">
                                                                {r.claimed_at} ·{' '}
                                                                {r.released_by || '-'}
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {!loading && filtered.length > 0 && (
                    <ClientPagination
                        pagination={pagination}
                        perPageOptions={[10, 25, 50]}
                        itemLabel="students"
                        compact
                    />
                )}

                <div className="px-5 py-3 border-t border-slate-100 dark:border-emerald-900/50 bg-slate-50/70 flex items-center justify-end shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" />
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
}
