import { AlertTriangle, History, PackageCheck } from 'lucide-react';
import { ServerPagination } from '../ui/Pagination';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StaffStockHistoryCards({
    myMovements,
    myAdjustments,
    movementRows = [],
    adjustmentRows = [],
}) {
    const { t } = usePreferences();

    const statusLabel = (st) => {
        const key = `portal.status_${st}`;
        const translated = t(key);
        return translated === key ? st : translated;
    };

    const statusBadgeClass = (st) => {
        if (st === 'approved') return 'bg-emerald-100 text-emerald-800';
        if (st === 'rejected') return 'bg-rose-100 text-rose-700';
        return 'bg-amber-100 text-amber-800';
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="ss-card overflow-hidden flex flex-col justify-between">
                <div>
                    <CardHeader
                        icon={History}
                        title={t('staff.stock.hist_in_title')}
                        tone="emerald"
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {movementRows.map((m) => (
                                <li
                                    key={m.id}
                                    className="py-2.5 flex items-start justify-between gap-2"
                                >
                                    <div className="min-w-0 break-words">
                                        <span className="font-semibold text-slate-900">
                                            {m.product?.name}
                                        </span>{' '}
                                        <span className="font-mono text-[11px] text-slate-400">
                                            ({m.reference_number})
                                        </span>
                                        {(m.supplier?.name || m.unit_cost !== null) && (
                                            <div className="text-[11px] text-slate-500 mt-0.5">
                                                {m.supplier?.name ||
                                                    t('staff.stock.direct_supplier')}
                                                {m.unit_cost !== null &&
                                                    ` · ${formatCurrency(m.unit_cost)}/unit`}
                                            </div>
                                        )}
                                    </div>
                                    <span className="font-mono font-bold text-emerald-700 shrink-0">
                                        +{Math.abs(Number(m.quantity_change || 0))}
                                    </span>
                                </li>
                            ))}
                            {movementRows.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={PackageCheck}
                                        tone="emerald"
                                        compact
                                        title={t('staff.stock.hist_in_empty_title')}
                                        description={t('staff.stock.hist_in_empty_desc')}
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
                <ServerPagination
                    paginator={myMovements}
                    pageName="movements_page"
                    perPageParam="movements_per_page"
                    itemLabel={t('staff.stock.item_deliveries')}
                    compact
                />
            </div>

            <div className="ss-card overflow-hidden flex flex-col justify-between">
                <div>
                    <CardHeader
                        icon={AlertTriangle}
                        title={t('staff.stock.hist_adj_title')}
                        tone="amber"
                        compact
                    />
                    <div className="ss-card-body">
                        <ul className="divide-y divide-slate-100 text-xs">
                            {adjustmentRows.map((a) => {
                                const delta = Number(a.quantity_delta || 0);
                                const signedDelta = delta > 0 ? `+${delta}` : String(delta);
                                return (
                                    <li
                                        key={a.id}
                                        className="py-2.5 flex items-start justify-between gap-2"
                                    >
                                        <div className="min-w-0 flex-1 break-words">
                                            <div>
                                                <strong className="text-slate-900">
                                                    {a.product?.name}
                                                </strong>{' '}
                                                <span
                                                    className={`font-mono font-bold ${
                                                        delta > 0
                                                            ? 'text-emerald-700'
                                                            : 'text-rose-700'
                                                    }`}
                                                >
                                                    ({signedDelta})
                                                </span>{' '}
                                                <span className="text-slate-600">— {a.reason}</span>
                                            </div>
                                            {(a.review_remarks || a.reviewer?.name) && (
                                                <div className="mt-1 rounded-lg bg-slate-50 border border-slate-200/70 px-2.5 py-1.5 text-[11px] text-slate-600">
                                                    {a.reviewer?.name && (
                                                        <span className="font-semibold text-slate-700">
                                                            {t('staff.stock.reviewed_by', {
                                                                name: a.reviewer.name,
                                                            })}
                                                        </span>
                                                    )}
                                                    {a.review_remarks && (
                                                        <span className="block text-slate-600 mt-0.5">
                                                            <strong className="text-slate-700">
                                                                {t('staff.stock.head_remarks')}
                                                            </strong>{' '}
                                                            {a.review_remarks}
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                        <span
                                            className={`uppercase px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${statusBadgeClass(
                                                a.status
                                            )}`}
                                        >
                                            {statusLabel(a.status)}
                                        </span>
                                    </li>
                                );
                            })}
                            {adjustmentRows.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={AlertTriangle}
                                        tone="amber"
                                        compact
                                        title={t('staff.stock.hist_adj_empty_title')}
                                        description={t('staff.stock.hist_adj_empty_desc')}
                                    />
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
                <ServerPagination
                    paginator={myAdjustments}
                    pageName="adjustments_page"
                    perPageParam="adjustments_per_page"
                    itemLabel={t('staff.stock.item_requests')}
                    compact
                />
            </div>
        </div>
    );
}
