import { useForm } from '@inertiajs/react';
import { KeyRound, MessageSquareWarning, UserCheck } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';

export default function VoidSaleModal({ sale, heads = [], onClose }) {
    const form = useForm({
        mode: heads.length > 0 ? 'pin' : 'request',
        head_id: '',
        override_pin: '',
        reason: '',
    });

    if (!sale) return null;

    const submit = (e) => {
        e.preventDefault();
        form.post(`/staff/pos/sales/${sale.id}/void`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onClose();
            },
        });
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-6">
                <h2 className="text-base font-bold text-slate-900">
                    Void Sale: <span className="font-mono">{sale.receipt_number}</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                    Amount: <strong>₱{Number(sale.total_amount).toFixed(2)}</strong>. Voiding
                    automatically returns all items back to inventory and recalculates your shift
                    cash.
                </p>

                <form onSubmit={submit} className="mt-4 space-y-3.5">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            disabled={heads.length === 0}
                            onClick={() => form.setData('mode', 'pin')}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer disabled:opacity-40 ${
                                form.data.mode === 'pin'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-300'
                            }`}
                        >
                            Head Override PIN
                        </button>
                        <button
                            type="button"
                            onClick={() => form.setData('mode', 'request')}
                            className={`rounded-lg border px-3 py-2 text-xs font-semibold cursor-pointer ${
                                form.data.mode === 'request'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-white text-slate-700 border-slate-300'
                            }`}
                        >
                            Send Approval Request
                        </button>
                    </div>

                    {form.data.mode === 'pin' && (
                        <>
                            <div>
                                <FieldLabel icon={UserCheck} required>
                                    Authorizing Head
                                </FieldLabel>
                                <select
                                    required
                                    value={form.data.head_id}
                                    onChange={(e) => form.setData('head_id', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                                >
                                    <option value="" disabled>
                                        Select authorizing head...
                                    </option>
                                    {heads.map((h) => (
                                        <option key={h.id} value={h.id}>
                                            {h.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <FieldLabel
                                    icon={KeyRound}
                                    required
                                    value={form.data.override_pin}
                                    maxLength={6}
                                >
                                    6-Digit Head Override PIN
                                </FieldLabel>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={6}
                                    required
                                    value={form.data.override_pin}
                                    onChange={(e) => form.setData('override_pin', e.target.value)}
                                    placeholder="••••••"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono tracking-widest"
                                />
                                {form.errors.override_pin && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.override_pin}
                                    </p>
                                )}
                            </div>
                        </>
                    )}

                    <div>
                        <FieldLabel
                            icon={MessageSquareWarning}
                            required
                            value={form.data.reason}
                            maxLength={500}
                        >
                            Void Reason
                        </FieldLabel>
                        <textarea
                            rows={2}
                            required
                            minLength={5}
                            maxLength={500}
                            value={form.data.reason}
                            onChange={(e) => form.setData('reason', e.target.value)}
                            placeholder="Explain why this transaction is being voided..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        {form.errors.reason && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.reason}</p>
                        )}
                    </div>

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
                            className="rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                        >
                            {form.processing
                                ? 'Processing...'
                                : form.data.mode === 'pin'
                                  ? 'Authorize & Void Now'
                                  : 'Submit Void Request'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
