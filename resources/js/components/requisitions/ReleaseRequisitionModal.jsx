import { useForm } from '@inertiajs/react';
import { KeyRound, User } from 'lucide-react';
import SignaturePad from './SignaturePad';
import FieldLabel from '../ui/FieldLabel';

export default function ReleaseRequisitionModal({ requisition, onClose }) {
    const form = useForm({
        received_by_name: requisition?.requester_name || '',
        verification_method: 'pin',
        access_pin: '',
        signature_data: '',
    });

    if (!requisition) return null;

    const submit = (e) => {
        e.preventDefault();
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

                <div className="my-3 rounded-lg bg-emerald-50/60 border border-emerald-100 p-3 text-xs space-y-1">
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
                    <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                        {form.errors.items}
                    </div>
                )}

                <form onSubmit={submit} className="space-y-3.5">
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
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                                form.data.verification_method === 'pin'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-300'
                            }`}
                        >
                            Verify via Dept PIN
                        </button>
                        <button
                            type="button"
                            onClick={() => form.setData('verification_method', 'signature')}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                                form.data.verification_method === 'signature'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-300'
                            }`}
                        >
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
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tracking-widest"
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
                            className="rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold px-3.5 py-2 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                        >
                            {form.processing ? 'Releasing...' : 'Confirm Release & Deduct Stock'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
