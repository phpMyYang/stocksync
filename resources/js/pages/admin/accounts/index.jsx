import { useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router, useForm, usePage } from '@inertiajs/react';
import {
    KeyRound,
    Lock,
    Mail,
    Save,
    Shield,
    ShieldCheck,
    Trash2,
    User,
    UserCheck,
    UserCog,
    UserPlus,
    UserX,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

const ROLE_OPTIONS = [
    { value: 'head', label: 'Operations Head' },
    { value: 'admin', label: 'System Admin' },
];

function AccountRow({ account, isSelf, rowNumber }) {
    const confirm = useConfirm();
    const [resetting, setResetting] = useState(false);
    const { data, setData, put, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });

    const submitReset = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Reset Core Account Password?',
            message: 'The user will need to sign in with this newly assigned password.',
            confirmLabel: 'Reset Password',
            tone: 'amber',
            details: [
                { label: 'Account', value: account.name },
                { label: 'Email', value: account.email },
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
            title: account.is_active ? 'Deactivate Core Account?' : 'Activate Core Account?',
            message: account.is_active
                ? 'This user will be blocked from signing in until reactivated.'
                : 'This user will regain access to their assigned workspace.',
            confirmLabel: account.is_active ? 'Deactivate' : 'Activate',
            tone: account.is_active ? 'rose' : 'emerald',
            details: [
                { label: 'Account', value: account.name },
                { label: 'Role', value: account.role },
            ],
        });
        if (!ok) return;
        router.patch(`/admin/accounts/${account.id}/toggle-status`, {}, { preserveScroll: true });
    };

    const softDelete = async () => {
        const ok = await confirm({
            title: 'Move Core Account to Recycle Bin?',
            message: 'This account will be archived and can be restored from the Recycle Bin.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [
                { label: 'Account', value: account.name },
                { label: 'Email', value: account.email },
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
                            <span className="text-[11px] text-emerald-700 font-medium">(You)</span>
                        )}
                    </div>
                    <div className="text-xs text-slate-500">{account.email}</div>
                </td>
                <td>
                    <span className="uppercase text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {account.role}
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
                        {account.is_active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td className="ss-sticky-action-td">
                    <ActionButtons
                        actions={[
                            {
                                key: 'reset',
                                label: resetting ? 'Cancel Password Reset' : 'Reset Password',
                                icon: resetting ? X : KeyRound,
                                tone: 'default',
                                onClick: () => setResetting((prev) => !prev),
                            },
                            {
                                key: 'status',
                                label: account.is_active
                                    ? 'Deactivate Account'
                                    : 'Activate Account',
                                icon: account.is_active ? UserX : UserCheck,
                                tone: account.is_active ? 'amber' : 'emerald',
                                hidden: isSelf,
                                onClick: toggleStatus,
                            },
                            {
                                key: 'delete',
                                label: 'Move to Recycle Bin',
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
                                    New Password
                                </FieldLabel>
                                <input
                                    type="password"
                                    required
                                    placeholder="Enter new password"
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
                                    Confirm Password
                                </FieldLabel>
                                <input
                                    type="password"
                                    required
                                    placeholder="Re-enter new password"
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
                                    {processing ? 'Saving...' : 'Save New Password'}
                                </button>
                            </div>
                        </form>
                    </td>
                </tr>
            )}
        </>
    );
}

export default function CoreAccountsIndex({ accounts = null }) {
    const confirm = useConfirm();
    const accountRows = Array.isArray(accounts) ? accounts : accounts?.data || [];
    const currentUserId = usePage().props.auth?.user?.id;
    const rowOffset = getRowOffset(accounts);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        role: '',
        password: '',
        password_confirmation: '',
        override_pin: '',
    });

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Create Core Account?',
            message: 'Provision this privileged Admin or Operations Head account?',
            confirmLabel: 'Create Account',
            tone: 'emerald',
            details: [
                { label: 'Full Name', value: data.name },
                { label: 'Email', value: data.email },
                { label: 'Role', value: data.role },
            ],
        });
        if (!ok) return;
        post('/admin/accounts', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Core Account Management (Admin & Head)">
            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={UserPlus}
                    title="Create Core Account"
                    subtitle="Provision privileged System Admin and Operations Head accounts"
                    tone="emerald"
                />
                <div className="ss-card-body">
                    <form onSubmit={submit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                            <div>
                                <FieldLabel icon={User} required value={data.name} maxLength={255}>
                                    Full Name
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    maxLength={255}
                                    placeholder="e.g., Maria Clara Santos"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="ss-input"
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
                                    placeholder="name@school.edu.ph"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="ss-input"
                                />
                                {errors.email && (
                                    <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                                )}
                            </div>
                            <div>
                                <FieldLabel icon={Shield} required>
                                    Role
                                </FieldLabel>
                                <PremiumSelect
                                    required
                                    searchable={false}
                                    value={data.role}
                                    onChange={(val) => setData('role', val)}
                                    options={ROLE_OPTIONS}
                                    placeholder="Select account role..."
                                />
                                {errors.role && (
                                    <p className="text-xs text-rose-600 mt-1">{errors.role}</p>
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
                            {data.role === 'head' && (
                                <div>
                                    <FieldLabel
                                        icon={KeyRound}
                                        value={data.override_pin}
                                        maxLength={6}
                                    >
                                        Head Override PIN (6 Digits)
                                    </FieldLabel>
                                    <input
                                        type="password"
                                        inputMode="numeric"
                                        maxLength={6}
                                        value={data.override_pin}
                                        onChange={(e) => setData('override_pin', e.target.value)}
                                        className="ss-input font-mono tracking-widest"
                                        placeholder="••••••"
                                    />
                                    {errors.override_pin && (
                                        <p className="text-xs text-rose-600 mt-1">
                                            {errors.override_pin}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <UserPlus className="h-3.5 w-3.5" />
                            {processing ? 'Creating...' : 'Create Account'}
                        </button>
                    </form>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Shield}
                    title="Registered Core Accounts"
                    subtitle="Manage core account roles, passwords, and active status"
                    tone="blue"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[680px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Account</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th className="ss-sticky-action-th">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {accountRows.map((acc, idx) => (
                                    <AccountRow
                                        key={acc.id}
                                        account={acc}
                                        isSelf={acc.id === currentUserId}
                                        rowNumber={rowOffset + idx + 1}
                                    />
                                ))}
                                {accountRows.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="ss-td-empty">
                                            <EmptyState
                                                icon={UserCog}
                                                tone="blue"
                                                compact
                                                title="No core accounts found"
                                                description="Use the Create Core Account form above to provision an Admin or Operations Head."
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ServerPagination paginator={accounts} itemLabel="accounts" />
            </div>
        </AppLayout>
    );
}
