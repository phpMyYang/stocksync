import { AlertTriangle, History, PackageCheck } from 'lucide-react';
import { ServerPagination } from '../ui/Pagination';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';

export default function StaffStockHistoryCards({
    myMovements,
    myAdjustments,
    movementRows = [],
    adjustmentRows = [],
}) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="ss-card overflow-hidden flex flex-col justify-between">
                <div>
                    <CardHeader
                        icon={History}
                        title="My Recent Stock-In Encodings"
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
                                        title="No deliveries encoded yet"
                                        description="Supplier deliveries you encode using the form above will be listed here."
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
                    itemLabel="deliveries"
                    compact
                />
            </div>

            <div className="ss-card overflow-hidden flex flex-col justify-between">
                <div>
                    <CardHeader
                        icon={AlertTriangle}
                        title="My Submitted Adjustment Requests"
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
                                        {a.status}
                                    </span>
                                </li>
                            ))}
                            {adjustmentRows.length === 0 && (
                                <li>
                                    <EmptyState
                                        icon={AlertTriangle}
                                        tone="amber"
                                        compact
                                        title="No adjustment requests yet"
                                        description="Damaged or missing item reports you submit for Head approval will appear here."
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
                    itemLabel="requests"
                    compact
                />
            </div>
        </div>
    );
}
