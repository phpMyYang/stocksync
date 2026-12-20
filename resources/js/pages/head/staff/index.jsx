import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Lock, Mail, ShieldCheck, User } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

const PERMISSION_FIELDS = [
    { key: 'can_access_pos', label: 'POS Counter' },
    { key: 'can_release_free_supplies', label: 'Free Kit Release' },
    { key: 'can_release_dept_requisitions', label: 'Dept Release' },
    { key: 'can_encode_dept_requisitions', label: 'Dept Encode' },
    { key: 'can_stock_in', label: 'Stock-In' },
];

function StaffPermissionRow({ member }) {
    const [perms, setPerms] = useState({ ...member.permissions });
    const [saving, setSaving] = useState(false);

    const togglePerm = (key) => {
        setPerms((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const savePermissions = () => {
        setSaving(true);
        router.put(`/head/staff/${member.id}/permissions`, perms, {
            preserveScroll: true,
            onFinish: () => setSaving(false),
        });
    };

    const toggleActive = () => {
        router.patch(`/head/staff/${member.id}/toggle-status`, {}, { preserveScroll: true });
    };

    return (
        <tr className="border-t border-slate-100 align-top">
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
            <td className="py-3.5 pl-3 text-right whitespace-nowrap space-x-2">
                <button
                    type="button"
                    disabled={saving}
                    onClick={savePermissions}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-3 py-1.5 cursor-pointer"
                >
                    {saving ? 'Saving...' : 'Save Matrix'}
                </button>
                <button
                    type="button"
                    onClick={toggleActive}
                    className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-1.5 cursor-pointer"
                >
                    {member.is_active ? 'Deactivate' : 'Activate'}
                </button>
            </td>
        </tr>
    );
}

export default function StaffIndex({ staffMembers = null }) {
    const staffRows = Array.isArray(staffMembers) ? staffMembers : staffMembers?.data || [];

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

    const createStaff = (e) => {
        e.preventDefault();
        post('/head/staff', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Staff & Module Permission Matrix">
            <div className="rounded-xl bg-white border border-emerald-100 p-5 mb-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">Create Staff Account</h2>
                <form onSubmit={createStaff} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {processing ? 'Creating...' : 'Create Staff'}
                    </button>
                </form>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                        Staff Permission Matrix
                    </h2>
                    <table className="w-full text-left border-collapse min-w-[640px]">
                        <thead>
                            <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                                <th className="py-2.5 pr-4">Staff Member</th>
                                <th className="py-2.5 px-3">Module Access Toggles</th>
                                <th className="py-2.5 pl-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {staffRows.map((member) => (
                                <StaffPermissionRow key={member.id} member={member} />
                            ))}
                            {staffRows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={3}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        No staff accounts found yet.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <ServerPagination paginator={staffMembers} itemLabel="staff members" />
            </div>
        </AppLayout>
    );
}
