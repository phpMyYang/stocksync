import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Lock,
    Mail,
    Save,
    ShieldCheck,
    User,
    UserCheck,
    UserPlus,
    Users,
    UserX,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

const PERMISSION_FIELDS = [
    { key: 'can_access_pos', labelKey: 'head.staff.perm_pos' },
    { key: 'can_release_free_supplies', labelKey: 'head.staff.perm_free' },
    { key: 'can_release_dept_requisitions', labelKey: 'head.staff.perm_dept_release' },
    { key: 'can_encode_dept_requisitions', labelKey: 'head.staff.perm_dept_encode' },
    { key: 'can_stock_in', labelKey: 'head.staff.perm_stock_in' },
];

function StaffPermissionRow({ member, rowNumber }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [perms, setPerms] = useState({ ...member.permissions });
    const [saving, setSaving] = useState(false);

    const togglePerm = (key) => {
        setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const savePermissions = async () => {
        const enabled = PERMISSION_FIELDS.filter((f) => perms[f.key]).map((f) => t(f.labelKey));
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
        setSaving(true);
        router.put(`/head/staff/${member.id}/permissions`, perms, {
            preserveScroll: true,
            onFinish: () => setSaving(false),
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

    return (
        <tr className="align-top">
            <td className="ss-td-num">{rowNumber}</td>
            <td className="py-3.5 pr-4">
                <div className="font-semibold text-slate-900">{member.name}</div>
                <div className="text-xs text-slate-500">{member.email}</div>
                <div className="mt-1.5">
                    <span
                        className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            member.is_active
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-700'
                        }`}
                    >
                        {member.is_active ? t('head.cat.active') : t('head.cat.inactive')}
                    </span>
                </div>
            </td>
            <td className="py-3.5 px-3">
                <div className="flex flex-wrap gap-2">
                    {PERMISSION_FIELDS.map((field) => (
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
            <td className="py-3.5 ss-sticky-action-td">
                <ActionButtons
                    actions={[
                        {
                            key: 'save',
                            label: saving
                                ? t('head.staff.saving_matrix')
                                : t('head.staff.save_matrix_btn'),
                            icon: Save,
                            tone: 'solidEmerald',
                            disabled: saving,
                            onClick: savePermissions,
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
                    ]}
                />
            </td>
        </tr>
    );
}

export default function StaffIndex({ staffMembers = null }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const staffRows = Array.isArray(staffMembers) ? staffMembers : staffMembers?.data || [];
    const rowOffset = getRowOffset(staffMembers);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        can_access_pos: false,
        can_release_free_supplies: false,
        can_release_dept_requisitions: false,
        can_encode_dept_requisitions: false,
        can_stock_in: false,
    });

    const createStaff = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('head.staff.confirm_create_title'),
            message: t('head.staff.confirm_create_msg'),
            confirmLabel: t('head.staff.create_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.stu.col_fullname'), value: data.name },
                { label: t('head.sup.email_label'), value: data.email },
            ],
        });
        if (!ok) return;
        post('/head/staff', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Staff & Module Permission Matrix">
            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={UserPlus}
                    title={t('head.staff.create_title')}
                    subtitle={t('head.staff.create_sub')}
                    tone="blue"
                />
                <form onSubmit={createStaff} className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div>
                            <FieldLabel icon={User} required value={data.name} maxLength={255}>
                                {t('head.stu.col_fullname')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={255}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="ss-input"
                                placeholder="Juan Dela Cruz"
                            />
                            {errors.name && (
                                <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Mail} required value={data.email} maxLength={255}>
                                {t('head.sup.email_label')}
                            </FieldLabel>
                            <input
                                type="email"
                                required
                                maxLength={255}
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="ss-input"
                                placeholder="juan@stocksync.local"
                            />
                            {errors.email && (
                                <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Lock} required>
                                {t('auth.password')}
                            </FieldLabel>
                            <input
                                type="password"
                                required
                                placeholder={t('head.staff.pw_placeholder')}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="ss-input"
                            />
                            {errors.password && (
                                <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={ShieldCheck} required>
                                {t('auth.reset.confirm_password')}
                            </FieldLabel>
                            <input
                                type="password"
                                required
                                placeholder={t('head.staff.pw_confirm_placeholder')}
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                    </div>

                    <div>
                        <p className="text-xs font-semibold text-slate-600 mb-2">
                            {t('head.staff.initial_perms')}
                        </p>
                        <div className="flex flex-wrap gap-3">
                            {PERMISSION_FIELDS.map((field) => (
                                <label
                                    key={field.key}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={!!data[field.key]}
                                        onChange={(e) => setData(field.key, e.target.checked)}
                                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                    {t(field.labelKey)}
                                </label>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <UserPlus className="h-3.5 w-3.5" />
                        {processing ? t('head.staff.creating') : t('head.staff.create_btn')}
                    </button>
                </form>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Users}
                    title={t('head.staff.matrix_title')}
                    subtitle={t('head.staff.matrix_sub')}
                    tone="blue"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[680px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('head.staff.col_member')}</th>
                                    <th>{t('head.staff.col_toggles')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {staffRows.map((member, idx) => (
                                    <StaffPermissionRow
                                        key={member.id}
                                        member={member}
                                        rowNumber={rowOffset + idx + 1}
                                    />
                                ))}
                                {staffRows.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="ss-td-empty">
                                            <EmptyState
                                                icon={Users}
                                                tone="blue"
                                                title={t('head.staff.empty_title')}
                                                description={t('head.staff.empty_desc')}
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ServerPagination paginator={staffMembers} itemLabel={t('head.staff.item_label')} />
            </div>
        </AppLayout>
    );
}
