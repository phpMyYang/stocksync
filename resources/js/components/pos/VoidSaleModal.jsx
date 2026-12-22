import { useMemo } from 'react';
import { formatCurrency } from '../../lib/format';
import { useForm } from '@inertiajs/react';
import { Ban, KeyRound, MessageSquareWarning, Send, UserCheck, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import PremiumSelect from '../ui/PremiumSelect';
import { useConfirm } from '../ui/ConfirmationModal';

export default function VoidSaleModal({ sale, heads = [], onClose }) {
    const confirm = useConfirm();
    const form = useForm({
        mode: heads.length > 0 ? 'pin' : 'request',
        head_id: '',
        override_pin: '',
        reason: '',
    });

    const headOptions = useMemo(() => heads.map((h) => ({ value: h.id, label: h.name })), [heads]);

    if (!sale) return null;

    const submit = async (e) => {
        e.preventDefault();
        const isPin = form.data.mode === 'pin';
        const ok = await confirm({
            title: isPin ? 'Authorize & Void This Sale Now?' : 'Submit Void Approval Request?',
            message: isPin
                ? 'Voiding immediately restores all sold items to inventory and adjusts your shift drawer.'
                : 'This void request will be queued for Operations Head approval.',
            confirmLabel: isPin ? 'Void Sale Now' : 'Submit Request',
            tone: isPin ? 'rose' : 'amber',
            details: [
                { label: 'Receipt #', value: sale.receipt_number },
                { label: 'Amount', value: formatCurrency(sale.total_amount) },
                { label: 'Reason', value: form.data.reason },
            ],
        });
        if (!ok) return;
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
                    Amount: <strong>{formatCurrency(sale.total_amount)}</strong>. Voiding
                    automatically returns all items back to inventory and recalculates your shift
                    cash.
                </p>

                <form onSubmit={submit} className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            disabled={heads.length === 0}
                            onClick={() => form.setData('mode', 'pin')}
                            className={`ss-btn border ${
                                form.data.mode === 'pin'
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <KeyRound className="h-3.5 w-3.5" />
                            Head Override PIN
                        </button>
                        <button
                            type="button"
                            onClick={() => form.setData('mode', 'request')}
                            className={`ss-btn border ${
                                form.data.mode === 'request'
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <Send className="h-3.5 w-3.5" />
                            Send Approval Request
                        </button>
                    </div>

                    {form.data.mode === 'pin' && (
                        <>
                            <div>
                                <FieldLabel icon={UserCheck} required>
                                    Authorizing Head
                                </FieldLabel>
                                <PremiumSelect
                                    required
                                    searchable
                                    value={form.data.head_id}
                                    onChange={(val) => form.setData('head_id', val)}
                                    options={headOptions}
                                    placeholder="Select authorizing head..."
                                    searchPlaceholder="Search head name..."
                                />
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
                                    className="ss-input font-mono tracking-widest"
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
                            className="ss-textarea"
                        />
                        {form.errors.reason && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.reason}</p>
                        )}
                    </div>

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
                            className="ss-btn bg-rose-600 hover:bg-rose-700 text-white"
                        >
                            <Ban className="h-3.5 w-3.5" />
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
