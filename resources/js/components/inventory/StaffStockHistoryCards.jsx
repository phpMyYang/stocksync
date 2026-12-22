import { AlertTriangle, History, PackageCheck } from 'lucide-react';
import { ServerPagination } from '../ui/Pagination';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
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
                                <li key={m.id} className="py-2 flex justify-between gap-2">
                                    <span className="min-w-0 break-words">
                                        <strong>{m.product?.name}</strong> ({m.reference_number})
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700 shrink-0">
                                        +{m.quantity_change}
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
                            {adjustmentRows.map((a) => (
                                <li key={a.id} className="py-2 flex justify-between gap-2">
                                    <span className="min-w-0 break-words">
                                        <strong>{a.product?.name}</strong> ({a.quantity_delta}) —{' '}
                                        {a.reason}
                                    </span>
                                    <span className="uppercase font-semibold text-slate-600 shrink-0">
                                        {statusLabel(a.status)}
                                    </span>
                                </li>
                            ))}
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
