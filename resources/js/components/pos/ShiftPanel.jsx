import { useForm } from '@inertiajs/react';
import { Banknote, Lock, PlayCircle, StickyNote, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { useConfirm } from '../ui/ConfirmationModal';

export function OpenShiftCard() {
    const confirm = useConfirm();
    const form = useForm({
        opening_cash: '0',
        notes: '',
    });

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Open POS Shift?',
            message: 'Confirm your starting cash drawer float to open a new POS shift.',
            confirmLabel: 'Open Shift',
            tone: 'emerald',
            details: [
                {
                    label: 'Opening Float',
                    value: `₱${Number(form.data.opening_cash || 0).toFixed(2)}`,
                },
                ...(form.data.notes ? [{ label: 'Notes', value: form.data.notes }] : []),
            ],
        });
        if (!ok) return;
        form.post('/staff/pos/shifts/open', { preserveScroll: true });
    };

    return (
        <div className="max-w-lg mx-auto rounded-2xl bg-white border border-emerald-100 p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Open POS Shift</h2>
            <p className="text-xs text-slate-500 mt-1">
                Declare your starting cash drawer float before scanning or selling school supplies.
            </p>

            <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                    <FieldLabel icon={Banknote} required>
                        Opening Cash Float (₱)
                    </FieldLabel>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        placeholder="0.00"
                        value={form.data.opening_cash}
                        onChange={(e) => form.setData('opening_cash', e.target.value)}
                        className="ss-input text-base font-mono font-bold"
                    />
                    {form.errors.opening_cash && (
                        <p className="text-xs text-rose-600 mt-1">{form.errors.opening_cash}</p>
                    )}
                    {form.errors.shift && (
                        <p className="text-xs text-rose-600 mt-1">{form.errors.shift}</p>
                    )}
                    {form.errors.school_year && (
                        <p className="text-xs text-rose-600 mt-1">{form.errors.school_year}</p>
                    )}
                </div>

                <div>
                    <FieldLabel icon={StickyNote} value={form.data.notes} maxLength={300}>
                        Shift Notes
                    </FieldLabel>
                    <input
                        type="text"
                        maxLength={300}
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder="e.g., Morning Counter A"
                        className="ss-input"
                    />
                </div>

                <button
                    type="submit"
                    disabled={form.processing}
                    className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                    <PlayCircle className="h-4 w-4" />
                    {form.processing ? 'Opening Shift...' : 'Open Shift & Start Selling'}
                </button>
            </form>
        </div>
    );
}

export function CloseShiftModal({ shift, onClose }) {
    const confirm = useConfirm();
    const form = useForm({
        declared_cash: '',
        notes: '',
    });

    if (!shift) return null;

    const declaredNum = Number(form.data.declared_cash || 0);
    const expectedNum = Number(shift.expected_cash || 0);
    const previewVariance = declaredNum - expectedNum;

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Close POS Shift & Submit Remittance?',
            message: 'Closing your shift locks further sales until a new shift is opened.',
            confirmLabel: 'Close Shift',
            tone: 'amber',
            details: [
                { label: 'Shift', value: shift.shift_number },
                { label: 'Expected Cash', value: `₱${expectedNum.toFixed(2)}` },
                { label: 'Counted Cash', value: `₱${declaredNum.toFixed(2)}` },
                {
                    label: 'Variance',
                    value: `${previewVariance >= 0 ? '+' : ''}₱${previewVariance.toFixed(2)}`,
                },
            ],
        });
        if (!ok) return;
        form.post('/staff/pos/shifts/close', {
            preserveScroll: true,
            onSuccess: () => onClose(),
        });
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-6">
                <h2 className="text-base font-bold text-slate-900">
                    End-of-Shift Cash Declaration
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                    Shift <strong className="font-mono">{shift.shift_number}</strong> · Expected
                    Cash in Drawer:{' '}
                    <strong className="font-mono text-emerald-700">
                        ₱{expectedNum.toFixed(2)}
                    </strong>
                </p>

                <form onSubmit={submit} className="mt-4 space-y-4">
                    <div>
                        <FieldLabel icon={Banknote} required>
                            Actual Counted Cash (₱)
                        </FieldLabel>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={form.data.declared_cash}
                            onChange={(e) => form.setData('declared_cash', e.target.value)}
                            className="ss-input text-base font-mono font-bold"
                            placeholder="0.00"
                        />
                        {form.data.declared_cash !== '' && (
                            <p
                                className={`text-xs font-mono font-semibold mt-1 ${
                                    previewVariance === 0
                                        ? 'text-emerald-700'
                                        : previewVariance > 0
                                          ? 'text-blue-700'
                                          : 'text-rose-700'
                                }`}
                            >
                                Variance: {previewVariance >= 0 ? '+' : ''}₱
                                {previewVariance.toFixed(2)}
                            </p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={StickyNote} value={form.data.notes} maxLength={300}>
                            Remittance Notes
                        </FieldLabel>
                        <textarea
                            rows={2}
                            maxLength={300}
                            value={form.data.notes}
                            onChange={(e) => form.setData('notes', e.target.value)}
                            placeholder="Note any overage/shortage explanation..."
                            className="ss-textarea"
                        />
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
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <Lock className="h-3.5 w-3.5" />
                            {form.processing ? 'Closing...' : 'Close Shift & Submit Remittance'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
