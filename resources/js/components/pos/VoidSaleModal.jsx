import { useEffect, useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { Ban, KeyRound, MessageSquareWarning, Send, UserCheck, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import PremiumSelect from '../ui/PremiumSelect';
import { useConfirm } from '../ui/ConfirmationModal';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function VoidSaleModal({ sale, heads = [], onClose }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const form = useForm({
        mode: heads.length > 0 ? 'pin' : 'request',
        head_id: '',
        override_pin: '',
        reason: '',
    });

    const headOptions = useMemo(() => heads.map((h) => ({ value: h.id, label: h.name })), [heads]);

    useEffect(() => {
        if (!sale) return;
        form.setData({
            mode: heads.length > 0 ? 'pin' : 'request',
            head_id: '',
            override_pin: '',
            reason: '',
        });
        form.clearErrors();
    }, [sale?.id, heads.length]);

    if (!sale) return null;

    const handleClose = () => {
        form.clearErrors();
        onClose();
    };

    const submit = async (e) => {
        e.preventDefault();
        const isPin = form.data.mode === 'pin';
        const ok = await confirm({
            title: isPin ? t('pos.void.confirm_pin_title') : t('pos.void.confirm_req_title'),
            message: isPin ? t('pos.void.confirm_pin_msg') : t('pos.void.confirm_req_msg'),
            confirmLabel: isPin ? t('pos.void.confirm_pin_btn') : t('pos.void.confirm_req_btn'),
            tone: isPin ? 'rose' : 'amber',
            details: [
                { label: t('staff.shifts.col_receipt'), value: sale.receipt_number },
                { label: t('pos.void.amount'), value: formatCurrency(sale.total_amount) },
                { label: t('pos.void.reason'), value: form.data.reason },
            ],
        });
        if (!ok) return;
        form.post(`/staff/pos/sales/${sale.id}/void`, {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                form.clearErrors();
                onClose();
            },
        });
    };

    return (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 print:hidden">
            <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-lg p-6">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-base font-bold text-slate-900">
                            {t('pos.void.title')}{' '}
                            <span className="font-mono">{sale.receipt_number}</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                            {t('pos.void.subtitle_prefix')}{' '}
                            <strong className="ss-money">
                                {formatCurrency(sale.total_amount)}
                            </strong>
                            . {t('pos.void.subtitle_suffix')}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label={t('common.close')}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {form.errors.sale && (
                    <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
                        {form.errors.sale}
                    </div>
                )}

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
                            {t('pos.void.mode_pin')}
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
                            {t('pos.void.mode_request')}
                        </button>
                    </div>

                    {form.data.mode === 'pin' && (
                        <>
                            <div>
                                <FieldLabel icon={UserCheck} required>
                                    {t('pos.void.head_label')}
                                </FieldLabel>
                                <PremiumSelect
                                    required
                                    searchable
                                    value={form.data.head_id}
                                    onChange={(val) => form.setData('head_id', val)}
                                    options={headOptions}
                                    placeholder={t('pos.void.head_placeholder')}
                                    searchPlaceholder={t('pos.void.head_search')}
                                />
                                {form.errors.head_id && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.head_id}
                                    </p>
                                )}
                            </div>
                            <div>
                                <FieldLabel
                                    icon={KeyRound}
                                    required
                                    value={form.data.override_pin}
                                    maxLength={6}
                                >
                                    {t('pos.void.pin_label')}
                                </FieldLabel>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    minLength={6}
                                    maxLength={6}
                                    pattern="[0-9]{6}"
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
                            {t('pos.void.reason_label')}
                        </FieldLabel>
                        <textarea
                            rows={2}
                            required
                            minLength={5}
                            maxLength={500}
                            value={form.data.reason}
                            onChange={(e) => form.setData('reason', e.target.value)}
                            placeholder={t('pos.void.reason_placeholder')}
                            className="ss-textarea"
                        />
                        {form.errors.reason && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.reason}</p>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ss-btn bg-rose-600 hover:bg-rose-700 text-white"
                        >
                            <Ban className="h-3.5 w-3.5" />
                            {form.processing
                                ? t('pos.void.processing')
                                : form.data.mode === 'pin'
                                  ? t('pos.void.submit_pin')
                                  : t('pos.void.submit_req')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
