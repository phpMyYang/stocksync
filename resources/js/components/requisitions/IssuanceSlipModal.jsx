import { Printer, X } from 'lucide-react';
import { useConfirm } from '../ui/ConfirmationModal';

export default function IssuanceSlipModal({ slip, branding = {}, onClose }) {
    const confirm = useConfirm();

    if (!slip) return null;

    const handlePrint = async () => {
        const ok = await confirm({
            title: 'Print Supply Issuance Slip?',
            message: 'Open the print dialog for this department issuance slip.',
            confirmLabel: 'Print Issuance Slip',
            tone: 'emerald',
            details: [
                { label: 'Reference #', value: slip.reference_number },
                { label: 'Department', value: slip.department?.name || '-' },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 80);
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
            <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-lg p-6 print:shadow-none print:border-0 print:max-w-full">
                <div className="text-center border-b border-slate-200 pb-3 mb-4">
                    {branding.school_logo && (
                        <img
                            src={`/storage/${branding.school_logo}`}
                            alt={branding.school_name}
                            className="h-10 w-10 rounded-lg object-cover mx-auto mb-1.5"
                        />
                    )}
                    <h2 className="text-base font-extrabold text-slate-900">
                        {branding.school_name || 'StockSync Academy'}
                    </h2>
                    <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mt-0.5">
                        Office Supplies Issuance Slip
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-y-1.5 text-xs mb-4 border-b border-slate-100 pb-3">
                    <div>
                        <span className="text-slate-400 block">Reference #</span>
                        <span className="font-mono font-bold text-slate-900">
                            {slip.reference_number}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">Department</span>
                        <span className="font-semibold text-slate-900">
                            {slip.department?.name} ({slip.department?.code})
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">Requested By</span>
                        <span>{slip.requester_name}</span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">Released At</span>
                        <span>
                            {String(slip.released_at || '')
                                .replace('T', ' ')
                                .slice(0, 19)}
                        </span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">Approved By (Head)</span>
                        <span>{slip.reviewer?.name || '-'}</span>
                    </div>
                    <div>
                        <span className="text-slate-400 block">Released By (Staff)</span>
                        <span>{slip.releaser?.name || '-'}</span>
                    </div>
                </div>

                <div className="ss-table-wrap mb-4">
                    <table className="ss-table">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>Supply Item</th>
                                <th className="text-right">Req</th>
                                <th className="text-right">Appr</th>
                                <th className="text-right">Released</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(slip.items || []).map((item, idx) => (
                                <tr key={item.id}>
                                    <td className="ss-td-num">{idx + 1}</td>
                                    <td>
                                        <span className="font-semibold text-slate-900">
                                            {item.product?.name}
                                        </span>
                                        <span className="text-[11px] text-slate-400 ml-1">
                                            ({item.product?.unit_of_measure})
                                        </span>
                                    </td>
                                    <td className="text-right font-mono">{item.requested_qty}</td>
                                    <td className="text-right font-mono">
                                        {item.approved_qty ?? 0}
                                    </td>
                                    <td className="text-right font-mono font-bold text-emerald-700">
                                        {item.released_qty}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-2">
                    <div className="flex justify-between">
                        <span className="text-slate-500">Received By:</span>
                        <span className="font-bold text-slate-900">{slip.received_by_name}</span>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-slate-500">Pickup Verification:</span>
                        <span className="uppercase font-semibold text-emerald-700">
                            {slip.pickup_verified_via}
                        </span>
                    </div>
                    {slip.signature_path && (
                        <div className="pt-2 border-t border-slate-200">
                            <p className="text-[11px] text-slate-400 mb-1">Captured Signature:</p>
                            <img
                                src={`/storage/${slip.signature_path}`}
                                alt="Receiver signature"
                                className="h-20 bg-white border border-slate-200 rounded p-1"
                            />
                        </div>
                    )}
                </div>

                <div className="mt-5 flex gap-2 print:hidden">
                    <button
                        type="button"
                        onClick={handlePrint}
                        className="ss-btn flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        Print Issuance Slip
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" />
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
