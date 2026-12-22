import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { KeyRound, Lock, Save, ShieldCheck, Trash2, UserCheck, UserX, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import ActionButtons from '../ui/ActionButtons';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function CoreAccountRow({ account, isSelf, rowNumber }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [resetting, setResetting] = useState(false);
    const { data, setData, put, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });

    const roleLabel =
        t(`role.${account.role}`) !== `role.${account.role}`
            ? t(`role.${account.role}`)
            : account.role;

    const submitReset = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('admin.acc.confirm_reset_title'),
            message: t('admin.acc.confirm_reset_msg'),
            confirmLabel: t('admin.acc.reset_pw'),
            tone: 'amber',
            details: [
                { label: t('admin.acc.col_account'), value: account.name },
                { label: t('head.sup.email_label'), value: account.email },
            ],
        });
        if (!ok) return;
        put(`/admin/accounts/${account.id}/reset-password`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setResetting(false);
            },
        });
    };

    const toggleStatus = async () => {
        const ok = await confirm({
            title: account.is_active
                ? t('admin.acc.confirm_deactivate_title')
                : t('admin.acc.confirm_activate_title'),
            message: account.is_active
                ? t('admin.acc.confirm_deactivate_msg')
                : t('admin.acc.confirm_activate_msg'),
            confirmLabel: account.is_active
                ? t('head.staff.deactivate_short')
                : t('head.staff.activate_short'),
            tone: account.is_active ? 'rose' : 'emerald',
            details: [
                { label: t('admin.acc.col_account'), value: account.name },
                { label: t('admin.acc.role_label'), value: roleLabel },
            ],
        });
        if (!ok) return;
        router.patch(`/admin/accounts/${account.id}/toggle-status`, {}, { preserveScroll: true });
    };

    const softDelete = async () => {
        const ok = await confirm({
            title: t('admin.acc.confirm_delete_title'),
            message: t('admin.acc.confirm_delete_msg'),
            confirmLabel: t('admin.acc.move_bin'),
            tone: 'rose',
            details: [
                { label: t('admin.acc.col_account'), value: account.name },
                { label: t('head.sup.email_label'), value: account.email },
            ],
        });
        if (!ok) return;
        router.delete(`/admin/accounts/${account.id}`, { preserveScroll: true });
    };

    return (
        <>
            <tr>
                <td className="ss-td-num">{rowNumber}</td>
                <td>
                    <div className="font-semibold text-slate-900">
                        {account.name}{' '}
                        {isSelf && (
                            <span className="text-[11px] text-emerald-700 font-medium">
                                {t('admin.acc.you_badge')}
                            </span>
                        )}
                    </div>
                    <div className="text-xs text-slate-500">{account.email}</div>
                </td>
                <td>
                    <span className="uppercase text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {roleLabel}
                    </span>
                </td>
                <td>
                    <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            account.is_active
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-700'
                        }`}
                    >
                        {account.is_active ? t('head.cat.active') : t('head.cat.inactive')}
                    </span>
                </td>
                <td className="ss-sticky-action-td">
                    <ActionButtons
                        actions={[
                            {
                                key: 'reset',
                                label: resetting
                                    ? t('admin.acc.cancel_reset')
                                    : t('admin.acc.reset_pw'),
                                icon: resetting ? X : KeyRound,
                                tone: 'default',
                                onClick: () => setResetting((prev) => !prev),
                            },
                            {
                                key: 'status',
                                label: account.is_active
                                    ? t('admin.acc.deactivate_acc')
                                    : t('admin.acc.activate_acc'),
                                icon: account.is_active ? UserX : UserCheck,
                                tone: account.is_active ? 'amber' : 'emerald',
                                hidden: isSelf,
                                onClick: toggleStatus,
                            },
                            {
                                key: 'delete',
                                label: t('admin.acc.move_bin'),
                                icon: Trash2,
                                tone: 'rose',
                                hidden: isSelf,
                                onClick: softDelete,
                            },
                        ]}
                    />
                </td>
            </tr>
            {resetting && (
                <tr className="bg-slate-50/70">
                    <td colSpan={5} className="p-3.5">
                        <form
                            onSubmit={submitReset}
                            className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                        >
                            <div>
                                <FieldLabel icon={Lock} required size="xs">
                                    {t('admin.acc.new_pw')}
                                </FieldLabel>
                                <input
                                    type="password"
                                    required
                                    placeholder={t('admin.acc.new_pw_placeholder')}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="ss-input-sm w-full"
                                />
                                {errors.password && (
                                    <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                                )}
                            </div>
                            <div>
                                <FieldLabel icon={ShieldCheck} required size="xs">
                                    {t('auth.reset.confirm_password')}
                                </FieldLabel>
                                <input
                                    type="password"
                                    required
                                    placeholder={t('admin.acc.confirm_pw_placeholder')}
                                    value={data.password_confirmation}
                                    onChange={(e) =>
                                        setData('password_confirmation', e.target.value)
                                    }
                                    className="ss-input-sm w-full"
                                />
                            </div>
                            <div>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="ss-btn-sm w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    {processing
                                        ? t('staff.stock.saving')
                                        : t('admin.acc.save_new_pw')}
                                </button>
                            </div>
                        </form>
                    </td>
                </tr>
            )}
        </>
    );
}
