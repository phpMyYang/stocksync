import { useEffect, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    BadgeCheck,
    KeyRound,
    Lock,
    Mail,
    Pencil,
    Phone,
    Save,
    ShieldCheck,
    Trash2,
    User,
    UserCheck,
    UserX,
    X,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import ActionButtons from '../ui/ActionButtons';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../auth/PasswordStrengthIndicator';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export const STAFF_PERMISSION_FIELDS = [
    { key: 'can_access_pos', labelKey: 'head.staff.perm_pos' },
    { key: 'can_release_free_supplies', labelKey: 'head.staff.perm_free' },
    { key: 'can_release_dept_requisitions', labelKey: 'head.staff.perm_dept_release' },
    { key: 'can_encode_dept_requisitions', labelKey: 'head.staff.perm_dept_encode' },
    { key: 'can_stock_in', labelKey: 'head.staff.perm_stock_in' },
];

export default function StaffMemberRow({ member, rowNumber }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [perms, setPerms] = useState({ ...member.permissions });
    const [savingPerms, setSavingPerms] = useState(false);
    const [editing, setEditing] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [showResetPasswords, setShowResetPasswords] = useState(false);

    useEffect(() => {
        setPerms({ ...member.permissions });
    }, [member.permissions]);

    const editForm = useForm({
        name: member.name || '',
        email: member.email || '',
        contact_number: member.contact_number || '',
    });

    const resetForm = useForm({
        password: '',
        password_confirmation: '',
    });

    const { isStrong: isResetStrong } = evaluatePasswordStrength(resetForm.data.password);
    const resetPasswordsMatch =
        resetForm.data.password_confirmation.length > 0 &&
        resetForm.data.password === resetForm.data.password_confirmation;

    const statusText = member.is_active ? t('head.cat.active') : t('head.cat.inactive');
    const permsDirty = STAFF_PERMISSION_FIELDS.some(
        (f) => Boolean(perms[f.key]) !== Boolean(member.permissions?.[f.key])
    );

    const togglePerm = (key) => {
        setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleEdit = () => {
        setResetting(false);
        if (editing) {
            setEditing(false);
            return;
        }
        editForm.setData({
            name: member.name || '',
            email: member.email || '',
            contact_number: member.contact_number || '',
        });
        editForm.clearErrors();
        setEditing(true);
    };

    const savePermissions = async () => {
        if (!permsDirty) return;
        const enabled = STAFF_PERMISSION_FIELDS.filter((f) => perms[f.key]).map((f) =>
            t(f.labelKey)
        );
        const ok = await confirm({
            title: t('head.staff.confirm_save_title'),
            message: t('head.staff.confirm_save_msg'),
            confirmLabel: t('head.staff.confirm_save_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.staff.col_member'), value: member.name },
                {
                    label: t('head.staff.enabled_modules'),
                    value: enabled.length ? enabled.join(', ') : t('head.staff.none'),
                },
            ],
        });
        if (!ok) return;
        setSavingPerms(true);
        router.put(`/head/staff/${member.id}/permissions`, perms, {
            preserveScroll: true,
            onFinish: () => setSavingPerms(false),
        });
    };

    const submitEdit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('head.staff.confirm_update_title'),
            message: t('head.staff.confirm_update_msg'),
            confirmLabel: t('admin.acc.save_changes'),
            tone: 'blue',
            details: [
                { label: t('head.stu.col_fullname'), value: editForm.data.name },
                { label: t('head.sup.email_label'), value: editForm.data.email },
                ...(editForm.data.contact_number
                    ? [{ label: t('admin.acc.contact_label'), value: editForm.data.contact_number }]
                    : []),
            ],
        });
        if (!ok) return;
        editForm.put(`/head/staff/${member.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditing(false),
        });
    };

    const submitReset = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('head.staff.confirm_reset_title'),
            message: t('head.staff.confirm_reset_msg'),
            confirmLabel: t('admin.acc.reset_pw'),
            tone: 'amber',
            details: [
                { label: t('head.staff.col_member'), value: member.name },
                { label: t('head.sup.email_label'), value: member.email },
            ],
        });
        if (!ok) return;
        resetForm.put(`/head/staff/${member.id}/reset-password`, {
            preserveScroll: true,
            onSuccess: () => {
                resetForm.reset();
                setShowResetPasswords(false);
                setResetting(false);
            },
        });
    };

    const toggleActive = async () => {
        const ok = await confirm({
            title: member.is_active
                ? t('head.staff.confirm_deactivate_title')
                : t('head.staff.confirm_activate_title'),
            message: member.is_active
                ? t('head.staff.confirm_deactivate_msg')
                : t('head.staff.confirm_activate_msg'),
            confirmLabel: member.is_active
                ? t('head.staff.deactivate_short')
                : t('head.staff.activate_short'),
            tone: member.is_active ? 'rose' : 'emerald',
            details: [{ label: t('head.staff.col_member'), value: member.name }],
        });
        if (!ok) return;
        router.patch(`/head/staff/${member.id}/toggle-status`, {}, { preserveScroll: true });
    };

    const softDelete = async () => {
        const ok = await confirm({
            title: t('head.staff.confirm_delete_title'),
            message: t('head.staff.confirm_delete_msg'),
            confirmLabel: t('admin.acc.move_bin'),
            tone: 'rose',
            details: [
                { label: t('head.staff.col_member'), value: member.name },
                { label: t('head.sup.email_label'), value: member.email },
            ],
        });
        if (!ok) return;
        router.delete(`/head/staff/${member.id}`, { preserveScroll: true });
    };

    return (
        <>
            <tr className="align-top">
                <td className="ss-td-num">{rowNumber}</td>
                <td className="py-3 pr-4">
                    <div className="font-semibold text-slate-900 flex flex-wrap items-center gap-2">
                        <span>{member.name}</span>
                        <span
                            title={statusText}
                            aria-label={statusText}
                            className={`inline-block h-2.5 w-2.5 rounded-full shrink-0 ${
                                member.is_active
                                    ? 'bg-emerald-500 ring-2 ring-emerald-500/25'
                                    : 'bg-rose-500 ring-2 ring-rose-500/25'
                            }`}
                        />
                    </div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                        <span>{member.email}</span>
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                member.email_verified_at
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                            }`}
                        >
                            {member.email_verified_at && <BadgeCheck className="h-3 w-3" />}
                            {member.email_verified_at
                                ? t('admin.acc.verified_badge')
                                : t('admin.acc.unverified_badge')}
                        </span>
                    </div>
                </td>
                <td className="py-3 whitespace-nowrap">
                    {member.contact_number ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-700">
                            <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            {member.contact_number}
                        </span>
                    ) : (
                        <span className="text-xs text-slate-400">—</span>
                    )}
                </td>
                <td className="py-3 px-3">
                    <div className="flex flex-wrap gap-2">
                        {STAFF_PERMISSION_FIELDS.map((field) => (
                            <label
                                key={field.key}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                            >
                                <input
                                    type="checkbox"
                                    checked={!!perms[field.key]}
                                    onChange={() => togglePerm(field.key)}
                                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                {t(field.labelKey)}
                            </label>
                        ))}
                    </div>
                </td>
                <td className="py-3 ss-sticky-action-td">
                    <div className="inline-flex items-center justify-end gap-1.5">
                        <ActionButtons
                            maxInline={2}
                            actions={[
                                {
                                    key: 'save',
                                    label: savingPerms
                                        ? t('head.staff.saving_matrix')
                                        : t('head.staff.save_short'),
                                    icon: Save,
                                    tone: 'solidEmerald',
                                    disabled: savingPerms || !permsDirty,
                                    onClick: savePermissions,
                                },
                                {
                                    key: 'edit',
                                    label: editing
                                        ? t('head.staff.cancel_edit')
                                        : t('head.staff.edit_btn'),
                                    icon: editing ? X : Pencil,
                                    tone: 'blue',
                                    onClick: toggleEdit,
                                },
                            ]}
                        />
                        <ActionButtons
                            maxInline={0}
                            actions={[
                                {
                                    key: 'reset',
                                    label: resetting
                                        ? t('head.staff.cancel_edit')
                                        : t('admin.acc.reset_pw'),
                                    icon: resetting ? X : KeyRound,
                                    tone: 'default',
                                    onClick: () => {
                                        setEditing(false);
                                        resetForm.clearErrors();
                                        setResetting((prev) => !prev);
                                    },
                                },
                                {
                                    key: 'status',
                                    label: member.is_active
                                        ? t('head.staff.deactivate_btn')
                                        : t('head.staff.activate_btn'),
                                    icon: member.is_active ? UserX : UserCheck,
                                    tone: member.is_active ? 'amber' : 'emerald',
                                    onClick: toggleActive,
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
                    </div>
                </td>
            </tr>

            {editing && (
                <tr className="bg-blue-50/40">
                    <td colSpan={5} className="p-3.5">
                        <form
                            onSubmit={submitEdit}
                            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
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
