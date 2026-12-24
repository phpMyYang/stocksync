import { useMemo, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    BadgeCheck,
    KeyRound,
    Lock,
    Mail,
    Pencil,
    Phone,
    Save,
    Shield,
    ShieldCheck,
    Trash2,
    User,
    UserCheck,
    UserX,
    X,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import PremiumSelect from '../ui/PremiumSelect';
import ActionButtons from '../ui/ActionButtons';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../auth/PasswordStrengthIndicator';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function CoreAccountRow({ account, isSelf, rowNumber }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [resetting, setResetting] = useState(false);
    const [editing, setEditing] = useState(false);
    const [showResetPasswords, setShowResetPasswords] = useState(false);

    const roleOptions = useMemo(
        () => [
            { value: 'head', label: t('role.head') },
            { value: 'admin', label: t('role.admin') },
        ],
        [t]
    );

    const resetForm = useForm({
        password: '',
        password_confirmation: '',
    });

    const initialEditData = {
        name: account.name || '',
        email: account.email || '',
        contact_number: account.contact_number || '',
        role: account.role || 'head',
        override_pin: '',
    };
    const editForm = useForm(initialEditData);

    const { isStrong: isResetStrong } = evaluatePasswordStrength(resetForm.data.password);
    const resetPasswordsMatch =
        resetForm.data.password_confirmation.length > 0 &&
        resetForm.data.password === resetForm.data.password_confirmation;

    const roleLabel =
        t(`role.${account.role}`) !== `role.${account.role}`
            ? t(`role.${account.role}`)
            : account.role;

    const statusText = account.is_active ? t('head.cat.active') : t('head.cat.inactive');

    const submitEdit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('admin.acc.confirm_update_title'),
            message: t('admin.acc.confirm_update_msg'),
            confirmLabel: t('admin.acc.save_changes'),
            tone: 'blue',
            details: [
                { label: t('head.stu.col_fullname'), value: editForm.data.name },
                { label: t('head.sup.email_label'), value: editForm.data.email },
                ...(editForm.data.contact_number
                    ? [{ label: t('admin.acc.contact_label'), value: editForm.data.contact_number }]
                    : []),
                {
                    label: t('admin.acc.role_label'),
                    value:
                        roleOptions.find((r) => r.value === editForm.data.role)?.label ||
                        editForm.data.role,
                },
            ],
        });
        if (!ok) return;
        editForm.put(`/admin/accounts/${account.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                editForm.setData('override_pin', '');
                setEditing(false);
            },
        });
    };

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
        resetForm.put(`/admin/accounts/${account.id}/reset-password`, {
            preserveScroll: true,
            onSuccess: () => {
                resetForm.reset();
                setShowResetPasswords(false);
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
                    <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-2">
                        <span>{account.name}</span>
                        <span
                            title={statusText}
                            aria-label={statusText}
                            className={`inline-block h-2.5 w-2.5 rounded-full shrink-0 ${
                                account.is_active
                                    ? 'bg-emerald-500 ring-2 ring-emerald-500/25'
                                    : 'bg-rose-500 ring-2 ring-rose-500/25'
                            }`}
                        />
                        {isSelf && (
                            <span className="text-[11px] text-emerald-700 font-medium">
                                {t('admin.acc.you_badge')}
                            </span>
                        )}
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                        <span>{account.email}</span>
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                account.email_verified_at
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                            }`}
                        >
                            {account.email_verified_at && <BadgeCheck className="h-3 w-3" />}
                            {account.email_verified_at
                                ? t('admin.acc.verified_badge')
                                : t('admin.acc.unverified_badge')}
                        </span>
                    </div>
                </td>
                <td className="whitespace-nowrap">
                    {account.contact_number ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-700">
                            <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            {account.contact_number}
                        </span>
                    ) : (
                        <span className="text-xs text-slate-400">—</span>
                    )}
                </td>
                <td>
                    <span className="uppercase text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {roleLabel}
                    </span>
                </td>
                <td className="ss-sticky-action-td">
                    <div className="inline-flex items-center justify-end gap-1.5">
                        <ActionButtons
                            maxInline={2}
                            actions={[
                                {
                                    key: 'edit',
                                    label: editing
                                        ? t('admin.acc.cancel_edit')
                                        : t('admin.acc.edit_acc'),
                                    icon: editing ? X : Pencil,
                                    tone: 'blue',
                                    onClick: () => {
                                        setResetting(false);
                                        if (editing) return setEditing(false);
                                        editForm.setData(initialEditData);
                                        editForm.clearErrors();
                                        setEditing(true);
                                    },
                                },
                                {
                                    key: 'reset',
                                    label: resetting
                                        ? t('admin.acc.cancel_reset')
                                        : t('admin.acc.reset_pw'),
                                    icon: resetting ? X : KeyRound,
                                    tone: 'default',
                                    onClick: () => {
                                        setEditing(false);
                                        resetForm.clearErrors();
                                        setResetting((prev) => !prev);
                                    },
                                },
                            ]}
                        />
                        {!isSelf && (
                            <ActionButtons
                                maxInline={0}
                                actions={[
                                    {
                                        key: 'status',
                                        label: account.is_active
                                            ? t('admin.acc.deactivate_acc')
                                            : t('admin.acc.activate_acc'),
                                        icon: account.is_active ? UserX : UserCheck,
                                        tone: account.is_active ? 'amber' : 'emerald',
                                        onClick: toggleStatus,
                                    },
                                    {
                                        key: 'delete',
                                        label: t('admin.acc.move_bin'),
                                        icon: Trash2,
                                        tone: 'rose',
                                        onClick: softDelete,
                                    },
                                ]}
                            />
                        )}
                    </div>
                </td>
            </tr>

            {editing && (
                <tr className="bg-blue-50/40">
                    <td colSpan={5} className="p-3.5">
                        <form
                            onSubmit={submitEdit}
                            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
                        >
                            <div>
                                <FieldLabel icon={User} required size="xs">
                                    {t('head.stu.col_fullname')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    maxLength={255}
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="ss-input-sm w-full"
                                />
                                {editForm.errors.name && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {editForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel icon={Mail} required size="xs">
                                    {t('head.sup.email_label')}
                                </FieldLabel>
                                <input
                                    type="email"
                                    required
                                    maxLength={255}
                                    value={editForm.data.email}
                                    onChange={(e) => editForm.setData('email', e.target.value)}
                                    className="ss-input-sm w-full"
                                />
                                {editForm.errors.email && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {editForm.errors.email}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel
                                    icon={Phone}
                                    size="xs"
                                    value={editForm.data.contact_number}
                                    maxLength={30}
                                >
                                    {t('admin.acc.contact_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={30}
                                    placeholder={t('admin.acc.contact_placeholder')}
                                    value={editForm.data.contact_number}
                                    onChange={(e) =>
                                        editForm.setData('contact_number', e.target.value)
                                    }
                                    className="ss-input-sm w-full"
                                />
                                {editForm.errors.contact_number && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {editForm.errors.contact_number}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel icon={Shield} required size="xs">
                                    {t('admin.acc.role_label')}
                                </FieldLabel>
                                <PremiumSelect
                                    disabled={isSelf}
                                    searchable={false}
                                    value={editForm.data.role}
                                    onChange={(val) =>
                                        editForm.setData((prev) => ({
                                            ...prev,
                                            role: val,
                                            override_pin: val === 'head' ? prev.override_pin : '',
                                        }))
                                    }
                                    options={roleOptions}
                                    placeholder={t('admin.acc.role_placeholder')}
                                />
                                {editForm.errors.role && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {editForm.errors.role}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel
                                    icon={KeyRound}
                                    size="xs"
                                    value={editForm.data.override_pin}
                                    maxLength={6}
                                >
                                    {t('admin.acc.override_pin_optional')}
                                </FieldLabel>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={6}
                                    disabled={editForm.data.role !== 'head'}
                                    value={editForm.data.override_pin}
                                    onChange={(e) =>
                                        editForm.setData('override_pin', e.target.value)
                                    }
                                    className="ss-input-sm w-full font-mono tracking-widest"
                                    placeholder="••••••"
                                />
                                {editForm.errors.override_pin && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {editForm.errors.override_pin}
                                    </p>
                                )}
                            </div>

                            <div>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="ss-btn-sm w-full bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    {editForm.processing
                                        ? t('staff.stock.saving')
                                        : t('admin.acc.save_changes')}
                                </button>
                            </div>
                        </form>
                    </td>
                </tr>
            )}

            {resetting && (
                <tr className="bg-slate-50/70">
                    <td colSpan={5} className="p-3.5">
                        <form onSubmit={submitReset} className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                <div>
                                    <FieldLabel icon={Lock} required size="xs">
                                        {t('admin.acc.new_pw')}
                                    </FieldLabel>
                                    <input
                                        type={showResetPasswords ? 'text' : 'password'}
                                        required
                                        placeholder={t('admin.acc.new_pw_placeholder')}
                                        value={resetForm.data.password}
                                        onChange={(e) =>
                                            resetForm.setData('password', e.target.value)
                                        }
                                        className="ss-input-sm w-full"
                                    />
                                    {resetForm.errors.password && (
                                        <p className="text-xs text-rose-600 mt-1">
                                            {resetForm.errors.password}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <FieldLabel icon={ShieldCheck} required size="xs">
                                        {t('auth.reset.confirm_password')}
                                    </FieldLabel>
                                    <input
                                        type={showResetPasswords ? 'text' : 'password'}
                                        required
                                        placeholder={t('admin.acc.confirm_pw_placeholder')}
                                        value={resetForm.data.password_confirmation}
                                        onChange={(e) =>
                                            resetForm.setData(
                                                'password_confirmation',
                                                e.target.value
                                            )
                                        }
                                        className="ss-input-sm w-full"
                                    />
                                </div>
                                <div>
                                    <button
                                        type="submit"
                                        disabled={
                                            resetForm.processing ||
                                            !isResetStrong ||
                                            !resetPasswordsMatch
                                        }
                                        className="ss-btn-sm w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white"
                                    >
                                        <Save className="h-3.5 w-3.5" />
                                        {resetForm.processing
                                            ? t('staff.stock.saving')
                                            : t('admin.acc.save_new_pw')}
                                    </button>
                                </div>
                            </div>

                            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={showResetPasswords}
                                    onChange={(e) => setShowResetPasswords(e.target.checked)}
                                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                {t('auth.show_passwords')}
                            </label>

                            <PasswordStrengthIndicator
                                password={resetForm.data.password}
                                confirmation={resetForm.data.password_confirmation}
                            />
                        </form>
                    </td>
                </tr>
            )}
        </>
    );
}
