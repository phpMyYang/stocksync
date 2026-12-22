import { useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router, useForm } from '@inertiajs/react';
import {
    Lock,
    Mail,
    Save,
    ShieldCheck,
    User,
    UserCheck,
    UserPlus,
    UserX,
    Users,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

const PERMISSION_FIELDS = [
    { key: 'can_access_pos', label: 'POS Counter' },
    { key: 'can_release_free_supplies', label: 'Free Kit Release' },
    { key: 'can_release_dept_requisitions', label: 'Dept Release' },
    { key: 'can_encode_dept_requisitions', label: 'Dept Encode' },
    { key: 'can_stock_in', label: 'Stock-In' },
];

function StaffPermissionRow({ member, rowNumber }) {
    const confirm = useConfirm();
    const [perms, setPerms] = useState({ ...member.permissions });
    const [saving, setSaving] = useState(false);

    const togglePerm = (key) => {
        setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const savePermissions = async () => {
        const enabled = PERMISSION_FIELDS.filter((f) => perms[f.key]).map((f) => f.label);
        const ok = await confirm({
            title: 'Save Staff Module Permissions?',
            message: 'Updated module access toggles will apply immediately for this staff member.',
            confirmLabel: 'Save Matrix',
            tone: 'emerald',
            details: [
                { label: 'Staff Member', value: member.name },
                { label: 'Enabled Modules', value: enabled.length ? enabled.join(', ') : 'None' },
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
            title: member.is_active ? 'Deactivate Staff Account?' : 'Activate Staff Account?',
            message: member.is_active
                ? 'Deactivated staff members cannot sign in until reactivated.'
                : 'This staff account will be allowed to sign in again.',
            confirmLabel: member.is_active ? 'Deactivate' : 'Activate',
            tone: member.is_active ? 'rose' : 'emerald',
            details: [{ label: 'Staff Member', value: member.name }],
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
                        {member.is_active ? 'Active' : 'Inactive'}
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
                            {field.label}
                        </label>
                    ))}
                </div>
            </td>
            <td className="py-3.5 ss-sticky-action-td">
                <ActionButtons
                    actions={[
                        {
                            key: 'save',
                            label: saving ? 'Saving Matrix...' : 'Save Permission Matrix',
                            icon: Save,
                            tone: 'solidEmerald',
                            disabled: saving,
                            onClick: savePermissions,
                        },
                        {
                            key: 'status',
                            label: member.is_active ? 'Deactivate Staff' : 'Activate Staff',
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
            title: 'Create New Staff Account?',
            message: 'Provision this staff account with the selected module permissions?',
            confirmLabel: 'Create Staff',
            tone: 'emerald',
            details: [
                { label: 'Full Name', value: data.name },
                { label: 'Email', value: data.email },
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
                    title="Create Staff Account"
                    subtitle="Provision counter staff with granular module permissions"
                    tone="emerald"
                />
                <div className="ss-card-body">
                    <form onSubmit={createStaff} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                            <div>
                                <FieldLabel icon={User} required value={data.name} maxLength={255}>
                                    Full Name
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
                                    Email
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
                                    Password
                                </FieldLabel>
                                <input
                                    type="password"
                                    required
                                    placeholder="Enter strong password"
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
                                    Confirm Password
                                </FieldLabel>
                                <input
                                    type="password"
                                    required
                                    placeholder="Re-enter password"
                                    value={data.password_confirmation}
                                    onChange={(e) =>
                                        setData('password_confirmation', e.target.value)
                                    }
                                    className="ss-input"
                                />
                            </div>
                        </div>

                        <div>
                            <p className="text-xs font-semibold text-slate-600 mb-2">
                                Initial Module Permissions:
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
                                        {field.label}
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
                            {processing ? 'Creating...' : 'Create Staff'}
                        </button>
                    </form>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={ShieldCheck}
                    title="Staff Permission Matrix"
                    subtitle="Toggle counter modules and account status in real time"
                    tone="blue"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[680px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Staff Member</th>
                                    <th>Module Access Toggles</th>
                                    <th className="ss-sticky-action-th">Actions</th>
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
                                                title="No staff accounts found yet"
                                                description="Use the Create Staff Account form above to provision counter staff and assign module permissions."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ServerPagination paginator={staffMembers} itemLabel="staff members" />
            </div>
        </AppLayout>
    );
}
