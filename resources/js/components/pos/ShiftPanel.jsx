import { useForm } from '@inertiajs/react';
import { Banknote, Lock, PlayCircle, StickyNote, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export function OpenShiftCard() {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const form = useForm({
        opening_cash: '0',
        notes: '',
    });

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('pos.open.confirm_title'),
            message: t('pos.open.confirm_msg'),
            confirmLabel: t('pos.open.confirm_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('pos.shift.opening_float'),
                    value: formatCurrency(form.data.opening_cash),
                },
                ...(form.data.notes
                    ? [{ label: t('pos.open.notes'), value: form.data.notes }]
                    : []),
            ],
        });
        if (!ok) return;
        form.post('/staff/pos/shifts/open', { preserveScroll: true });
    };

    return (
        <div className="max-w-lg mx-auto ss-card p-6">
            <CardHeader
                icon={PlayCircle}
                title={t('pos.open.title')}
                subtitle={t('pos.open.desc')}
                tone="emerald"
                bordered={false}
            />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <FieldLabel icon={Banknote} required>
                        {t('pos.open.float_label')}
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
                        {t('pos.open.notes_label')}
                    </FieldLabel>
                    <input
                        type="text"
                        maxLength={300}
                        value={form.data.notes}
                        onChange={(e) => form.setData('notes', e.target.value)}
                        placeholder={t('pos.open.notes_placeholder')}
                        className="ss-input"
                    />
                </div>

                <button
                    type="submit"
                    disabled={form.processing}
                    className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                    <PlayCircle className="h-4 w-4" />
                    {form.processing ? t('pos.open.opening') : t('pos.open.submit_btn')}
                </button>
            </form>
        </div>
    );
}

export function CloseShiftModal({ shift, onClose }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const form = useForm({
        declared_cash: '',
        notes: '',
    });

    if (!shift) return null;

    const declaredNum = Number(form.data.declared_cash || 0);
    const expectedNum = Number(shift.expected_cash || 0);
    const previewVariance = declaredNum - expectedNum;
    const formattedVariance = `${previewVariance > 0 ? '+' : ''}${formatCurrency(previewVariance)}`;

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('pos.close.confirm_title'),
            message: t('pos.close.confirm_msg'),
            confirmLabel: t('pos.close.confirm_btn'),
            tone: 'amber',
            details: [
                { label: t('staff.shifts.col_shift_short'), value: shift.shift_number },
                { label: t('pos.close.expected_cash'), value: formatCurrency(expectedNum) },
                { label: t('pos.close.counted_cash'), value: formatCurrency(declaredNum) },
                { label: t('staff.shifts.col_variance'), value: formattedVariance },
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
                <h2 className="text-base font-bold text-slate-900">{t('pos.close.title')}</h2>
                <p className="text-xs text-slate-500 mt-1">
                    {t('pos.close.expected_line', { shift: shift.shift_number })}{' '}
                    <strong className="ss-money text-emerald-700">
                        {formatCurrency(expectedNum)}
                    </strong>
                </p>

                <form onSubmit={submit} className="mt-4 space-y-4">
                    <div>
                        <FieldLabel icon={Banknote} required>
                            {t('pos.close.counted_label')}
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
                                className={`text-xs ss-money font-semibold mt-1 ${
                                    previewVariance === 0
                                        ? 'text-emerald-700'
                                        : previewVariance > 0
                                          ? 'text-blue-700'
                                          : 'text-rose-700'
                                }`}
                            >
                                {t('pos.close.variance_label')} {formattedVariance}
                            </p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={StickyNote} value={form.data.notes} maxLength={300}>
                            {t('pos.close.notes_label')}
                        </FieldLabel>
                        <textarea
                            rows={2}
                            maxLength={300}
                            value={form.data.notes}
                            onChange={(e) => form.setData('notes', e.target.value)}
                            placeholder={t('pos.close.notes_placeholder')}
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
                            {t('pos.close.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <Lock className="h-3.5 w-3.5" />
                            {form.processing ? t('pos.close.closing') : t('pos.close.submit_btn')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
