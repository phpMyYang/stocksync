import { useForm } from '@inertiajs/react';
import { Banknote, StickyNote } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';

export function OpenShiftCard() {
    const form = useForm({
        opening_cash: '0',
        notes: '',
    });

    const submit = (e) => {
        e.preventDefault();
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
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-base font-mono font-bold"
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
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                    />
                </div>

                <button
                    type="submit"
                    disabled={form.processing}
                    className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm cursor-pointer"
                >
                    {form.processing ? 'Opening Shift...' : 'Open Shift & Start Selling'}
                </button>
            </form>
        </div>
    );
}

export function CloseShiftModal({ shift, onClose }) {
    const form = useForm({
        declared_cash: '',
        notes: '',
    });

    if (!shift) return null;

    const declaredNum = Number(form.data.declared_cash || 0);
    const expectedNum = Number(shift.expected_cash || 0);
    const previewVariance = declaredNum - expectedNum;

    const submit = (e) => {
        e.preventDefault();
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

                <form onSubmit={submit} className="mt-4 space-y-3.5">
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
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-base font-mono font-bold"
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
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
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
                            className="rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                        >
                            {form.processing ? 'Closing...' : 'Close Shift & Submit Remittance'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
