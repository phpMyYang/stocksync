import { useForm } from '@inertiajs/react';
import { CheckCircle2, KeyRound, PenTool, User, X } from 'lucide-react';
import SignaturePad from './SignaturePad';
import FieldLabel from '../ui/FieldLabel';
import { useConfirm } from '../ui/ConfirmationModal';

export default function ReleaseRequisitionModal({ requisition, onClose }) {
    const confirm = useConfirm();
    const form = useForm({
        received_by_name: requisition?.requester_name || '',
        verification_method: 'pin',
        access_pin: '',
        signature_data: '',
    });

    if (!requisition) return null;

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Confirm Supply Release & Deduct Stock?',
            message: 'Approved quantities will be deducted from inventory and logged as released.',
            confirmLabel: 'Confirm Release',
            tone: 'emerald',
            details: [
                { label: 'Reference #', value: requisition.reference_number },
                { label: 'Department', value: requisition.department?.name || '-' },
                { label: 'Recipient', value: form.data.received_by_name },
                {
                    label: 'Verification',
                    value:
                        form.data.verification_method === 'pin'
                            ? 'Department PIN'
                            : 'Digital Signature',
                },
            ],
        });
        if (!ok) return;
        form.post(`/staff/requisitions/${requisition.id}/release`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
            <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-lg p-6 max-h-[90vh] overflow-y-auto">
                <h2 className="text-base font-bold text-slate-900">
                    Verify Pickup &amp; Release:{' '}
                    <span className="font-mono">{requisition.reference_number}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                    Department: <strong>{requisition.department?.name}</strong>
                </p>

                <div className="my-3 rounded-xl bg-emerald-50/60 border border-emerald-100 p-3 text-xs space-y-1">
                    <p className="font-semibold text-emerald-900 mb-1">
                        Approved Items to Release:
                    </p>
                    {(requisition.items || [])
                        .filter((i) => Number(i.approved_qty) > 0)
                        .map((i) => (
                            <div key={i.id} className="flex justify-between">
                                <span>{i.product?.name}</span>
                                <span className="font-mono font-bold">
                                    {i.approved_qty} {i.product?.unit_of_measure} (On-hand:{' '}
                                    {i.product?.stock_quantity})
                                </span>
                            </div>
                        ))}
                </div>

                {form.errors.items && (
                    <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                        {form.errors.items}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <FieldLabel
                            icon={User}
                            required
                            value={form.data.received_by_name}
                            maxLength={150}
                        >
                            Name of Person Receiving Supplies
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={150}
                            placeholder="Enter recipient full name"
                            value={form.data.received_by_name}
                            onChange={(e) => form.setData('received_by_name', e.target.value)}
                            className="ss-input"
                        />
                        {form.errors.received_by_name && (
                            <p className="text-xs text-rose-600 mt-1">
                                {form.errors.received_by_name}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={() => form.setData('verification_method', 'pin')}
                            className={`ss-btn border ${
                                form.data.verification_method === 'pin'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <KeyRound className="h-3.5 w-3.5" />
                            Verify via Dept PIN
                        </button>
                        <button
                            type="button"
                            onClick={() => form.setData('verification_method', 'signature')}
                            className={`ss-btn border ${
                                form.data.verification_method === 'signature'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <PenTool className="h-3.5 w-3.5" />
                            Digital Signature Pad
                        </button>
                    </div>

                    {form.data.verification_method === 'pin' ? (
                        <div>
                            <FieldLabel
                                icon={KeyRound}
                                required
                                value={form.data.access_pin}
                                maxLength={6}
                            >
                                6-Digit Department Access PIN
                            </FieldLabel>
                            <input
                                type="password"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                value={form.data.access_pin}
                                onChange={(e) => form.setData('access_pin', e.target.value)}
                                placeholder="••••••"
                                className="ss-input font-mono tracking-widest"
                            />
                            {form.errors.access_pin && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {form.errors.access_pin}
                                </p>
                            )}
                        </div>
                    ) : (
                        <div>
                            <SignaturePad onChange={(uri) => form.setData('signature_data', uri)} />
                            {form.errors.signature_data && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {form.errors.signature_data}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {form.processing ? 'Releasing...' : 'Confirm Release & Deduct Stock'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
