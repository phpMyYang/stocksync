import { ClipboardList, Hash, RotateCcw, Search, SearchX } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import EmptyState from '../ui/EmptyState';

export default function PortalStatusTracker({
    trackInput = '',
    onTrackInputChange,
    onLookup,
    onClearReference,
    onSwitchToRequest,
    trackedReference = '',
    trackedRequisition = null,
    statusBadgeMap = {},
}) {
    return (
        <div className="max-w-2xl mx-auto space-y-5">
            <form onSubmit={onLookup} className="ss-card p-5 space-y-2">
                <FieldLabel icon={Hash} required>
                    Requisition Reference Number
                </FieldLabel>
                <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                        type="text"
                        required
                        value={trackInput}
                        onChange={(e) => onTrackInputChange(e.target.value)}
                        placeholder="Enter Reference Number (e.g., REQ-20261218-XXXXXX)"
                        className="ss-input flex-1 font-mono uppercase"
                    />
                    <button
                        type="submit"
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                    >
                        <Search className="h-3.5 w-3.5" />
                        Track Status
                    </button>
                </div>
            </form>

            {!trackedReference && !trackedRequisition && (
                <div className="ss-card p-6">
                    <EmptyState
                        icon={Search}
                        tone="blue"
                        title="Enter a Reference Number to track your request"
                        description="Paste the REQ-... reference code issued after submitting your department requisition to view approval and pickup status."
                        action={
                            onSwitchToRequest
                                ? {
                                      label: 'Submit a New Request',
                                      icon: ClipboardList,
                                      variant: 'secondary',
                                      onClick: onSwitchToRequest,
                                  }
                                : null
                        }
                    />
                </div>
            )}

            {trackedReference && !trackedRequisition && (
                <div className="ss-card !border-rose-200 p-6">
                    <EmptyState
                        icon={SearchX}
                        tone="rose"
                        title={`Requisition "${trackedReference}" not found`}
                        description="Double-check the reference number for typos or confirm it with the Supply Office."
                        action={
                            onClearReference
                                ? {
                                      label: 'Try Another Reference',
                                      icon: RotateCcw,
                                      variant: 'outline',
                                      onClick: onClearReference,
                                  }
                                : null
                        }
                    />
                </div>
            )}

            {trackedRequisition && (
                <div className="ss-card p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                            <p className="font-mono text-base font-extrabold text-slate-900">
                                {trackedRequisition.reference_number}
                            </p>
                            <p className="text-xs text-slate-500">
                                {trackedRequisition.department} · Requested by{' '}
                                {trackedRequisition.requester_name}
                            </p>
                        </div>
                        <span
                            className={`uppercase text-xs font-bold px-3 py-1 rounded-full ${
                                statusBadgeMap[trackedRequisition.status] ||
                                'bg-slate-100 text-slate-700'
                            }`}
                        >
                            {String(trackedRequisition.status).replaceAll('_', ' ')}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
                        <div>
                            Submitted: <strong>{trackedRequisition.created_at}</strong>
                        </div>
                        <div>
                            Reviewed: <strong>{trackedRequisition.reviewed_at || 'Pending'}</strong>
                        </div>
                        <div>
                            Released: <strong>{trackedRequisition.released_at || '-'}</strong>
                        </div>
                    </div>

                    {trackedRequisition.review_remarks && (
                        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                            <strong>Head Remarks:</strong> {trackedRequisition.review_remarks}
                        </div>
                    )}

                    <div className="ss-table-wrap">
                        <table className="ss-table">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Supply Item</th>
                                    <th className="text-right">Requested</th>
                                    <th className="text-right">Approved</th>
                                    <th className="text-right">Released</th>
                                </tr>
                            </thead>
                            <tbody>
                                {trackedRequisition.items.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td className="ss-td-num">{idx + 1}</td>
                                        <td className="font-medium text-slate-900">
                                            {item.name} ({item.unit})
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.requested_qty}
                                        </td>
                                        <td className="text-right font-mono">
                                            {item.approved_qty ?? '-'}
                                        </td>
                                        <td className="text-right font-mono font-bold text-emerald-700">
                                            {item.released_qty}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
