import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { CheckCircle2, KeyRound, PenTool, User, X } from 'lucide-react';
import SignaturePad from './SignaturePad';
import FieldLabel from '../ui/FieldLabel';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ReleaseRequisitionModal({ requisition, onClose }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const form = useForm({
        received_by_name: requisition?.requester_name || '',
        verification_method: 'pin',
        access_pin: '',
        signature_data: '',
    });

    useEffect(() => {
        if (!requisition) return;
        form.setData({
            received_by_name: requisition.requester_name || '',
            verification_method: 'pin',
            access_pin: '',
            signature_data: '',
        });
        form.clearErrors();
    }, [requisition?.id]);

    if (!requisition) return null;

    const handleClose = () => {
        form.clearErrors();
        onClose();
    };

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('staff.req.modal_confirm_title'),
            message: t('staff.req.modal_confirm_msg'),
            confirmLabel: t('staff.req.modal_confirm_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.req.col_ref'), value: requisition.reference_number },
                { label: t('staff.req.col_dept'), value: requisition.department?.name || '-' },
                { label: t('staff.req.modal_recipient'), value: form.data.received_by_name },
                {
                    label: t('staff.req.modal_verification'),
                    value:
                        form.data.verification_method === 'pin'
                            ? t('staff.req.method_pin')
                            : t('staff.req.method_signature'),
                },
            ],
        });
        if (!ok) return;
        form.post(`/staff/requisitions/${requisition.id}/release`, {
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
            <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-lg p-6 max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-base font-bold text-slate-900">
                            {t('staff.req.modal_title')}{' '}
                            <span className="font-mono">{requisition.reference_number}</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t('staff.req.modal_dept')}{' '}
                            <strong>{requisition.department?.name}</strong>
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

                <div className="my-3 rounded-xl bg-emerald-50/60 border border-emerald-100 p-3 text-xs space-y-1">
                    <p className="font-semibold text-emerald-900 mb-1">
                        {t('staff.req.modal_items_heading')}
                    </p>
                    {(requisition.items || [])
                        .filter((i) => Number(i.approved_qty) > 0)
                        .map((i) => {
                            const isShort =
                                Number(i.product?.stock_quantity ?? 0) < Number(i.approved_qty);
                            return (
                                <div key={i.id} className="flex justify-between gap-2">
                                    <span>{i.product?.name}</span>
                                    <span
                                        className={`font-mono font-bold shrink-0 ${
                                            isShort ? 'text-rose-600' : ''
                                        }`}
                                    >
                                        {i.approved_qty} {i.product?.unit_of_measure}{' '}
                                        {t('staff.req.modal_onhand', {
                                            count: i.product?.stock_quantity,
                                        })}
                                    </span>
                                </div>
                            );
                        })}
                </div>

                {form.errors.items && (
                    <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                        {form.errors.items}
                    </div>
                )}
                {form.errors.status && (
                    <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                        {form.errors.status}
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
                            {t('staff.req.modal_receiver_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={150}
                            placeholder={t('staff.req.modal_receiver_placeholder')}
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
                            {t('staff.req.modal_verify_pin')}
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
                            {t('staff.req.modal_verify_sig')}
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
                                {t('staff.req.modal_pin_label')}
                            </FieldLabel>
                            <input
                                type="password"
                                inputMode="numeric"
                                minLength={6}
                                maxLength={6}
                                pattern="[0-9]{6}"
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
                            <SignaturePad
                                key={requisition.id}
                                onChange={(uri) => form.setData('signature_data', uri)}
                            />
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
                            onClick={handleClose}
                            className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('common.cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {form.processing
                                ? t('staff.req.modal_releasing')
                                : t('staff.req.modal_submit')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
