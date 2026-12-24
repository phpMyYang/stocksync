import { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, Users, X } from 'lucide-react';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import EmptyState from '../ui/EmptyState';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function CampaignClaimsModal({ campaign, onClose }) {
    const { locale } = usePreferences();
    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    useEffect(() => {
        if (!campaign?.id) return undefined;
        let cancelled = false;
        setLoading(true);
        setSearch('');
        setStatusFilter('all');

        fetch(`/head/free-supplies/${campaign.id}/claims`, {
            headers: { Accept: 'application/json' },
        })
            .then((r) => r.json())
            .then((json) => {
                if (!cancelled) setRows(json.rows || []);
            })
            .catch(() => {
                if (!cancelled) setRows([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [campaign?.id]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows.filter((r) => {
            if (statusFilter !== 'all' && r.status !== statusFilter) return false;
            if (!q) return true;
            return `${r.student_number} ${r.full_name} ${r.grade_level} ${r.section}`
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
            <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-[#0f1a15] shadow-2xl overflow-hidden">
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
                        aria-label="Close modal"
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
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={
                                locale === 'fil'
                                    ? 'Hanapin ang LRN, pangalan, o seksyon...'
                                    : 'Search LRN, student name, grade, or section...'
                            }
                            className="ss-input-sm w-full pl-8"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {['all', 'claimed', 'partial', 'unclaimed'].map((st) => (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setStatusFilter(st)}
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
                            <table className="ss-table min-w-[640px]">
                                <thead>
                                    <tr>
                                        <th>LRN / ID</th>
                                        <th>Student</th>
                                        <th>Grade & Section</th>
                                        <th>Status</th>
                                        <th>Claim # / Released</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagination.paginatedItems.map((r) => (
                                        <tr key={r.student_id}>
                                            <td className="font-mono text-xs font-semibold">
                                                {r.student_number}
                                            </td>
                                            <td className="font-medium text-slate-900">
                                                {r.full_name}
                                            </td>
                                            <td className="text-xs text-slate-600">
                                                {r.grade_level} — {r.section}
                                            </td>
                                            <td>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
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
                                            <td className="text-xs text-slate-500">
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
            </div>
        </div>
    );
}
