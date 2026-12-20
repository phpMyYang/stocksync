import { useState } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import { KeyRound, Lock, Mail, Shield, ShieldCheck, User } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

function AccountRow({ account, isSelf }) {
    const [resetting, setResetting] = useState(false);
    const { data, setData, put, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });

    const submitReset = (e) => {
        e.preventDefault();
        put(`/admin/accounts/${account.id}/reset-password`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setResetting(false);
            },
        });
    };

    const toggleStatus = () => {
        router.patch(`/admin/accounts/${account.id}/toggle-status`, {}, { preserveScroll: true });
    };

    const softDelete = () => {
        if (window.confirm(`Move ${account.name} to the Recycle Bin?`)) {
            router.delete(`/admin/accounts/${account.id}`, { preserveScroll: true });
        }
    };

    return (
        <>
            <tr className="border-t border-slate-100">
                <td className="py-3 pr-4">
                    <div className="font-semibold text-slate-900">
                        {account.name}{' '}
                        {isSelf && (
                            <span className="text-[11px] text-emerald-700 font-medium">(You)</span>
                        )}
                    </div>
                    <div className="text-xs text-slate-500">{account.email}</div>
                </td>
                <td className="py-3 px-3">
                    <span className="uppercase text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {account.role}
                    </span>
                </td>
                <td className="py-3 px-3">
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
                <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                    <button
                        type="button"
                        onClick={() => setResetting((prev) => !prev)}
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold px-2.5 py-1.5 text-slate-700 cursor-pointer"
                    >
                        {resetting ? 'Cancel Reset' : 'Reset Password'}
                    </button>
                    {!isSelf && (
                        <>
                            <button
                                type="button"
                                onClick={toggleStatus}
                                className="rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold px-2.5 py-1.5 text-emerald-800 cursor-pointer"
                            >
                                {account.is_active ? 'Deactivate' : 'Activate'}
                            </button>
                            <button
                                type="button"
                                onClick={softDelete}
                                className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold px-2.5 py-1.5 text-rose-700 cursor-pointer"
                            >
                                Recycle Bin
                            </button>
                        </>
                    )}
                </td>
            </tr>
            {resetting && (
                <tr className="bg-slate-50/70">
                    <td colSpan={4} className="p-3">
                        <form onSubmit={submitReset} className="flex flex-wrap items-end gap-3">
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
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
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
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs bg-white"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-1.5 cursor-pointer"
                            >
                                {processing ? 'Saving...' : 'Save New Password'}
                            </button>
                        </form>
                    </td>
                </tr>
            )}
        </>
    );
}

export default function CoreAccountsIndex({ accounts = null }) {
    const accountRows = Array.isArray(accounts) ? accounts : accounts?.data || [];
    const currentUserId = usePage().props.auth?.user?.id;
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        role: '',
        password: '',
        password_confirmation: '',
        override_pin: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/admin/accounts', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Core Account Management (Admin & Head)">
            <div className="rounded-xl bg-white border border-emerald-100 p-5 mb-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">Create Core Account</h2>
                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                            {errors.email && (
                                <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Shield} required>
                                Role
                            </FieldLabel>
                            <select
                                required
                                value={data.role}
                                onChange={(e) => setData('role', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                            >
                                <option value="" disabled>
                                    Select account role...
                                </option>
                                <option value="head">Operations Head</option>
                                <option value="admin">System Admin</option>
                            </select>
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
                        {data.role === 'head' && (
                            <div>
                                <FieldLabel icon={KeyRound} value={data.override_pin} maxLength={6}>
                                    Head Override PIN (6 Digits)
                                </FieldLabel>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={data.override_pin}
                                    onChange={(e) => setData('override_pin', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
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
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {processing ? 'Creating...' : 'Create Account'}
                    </button>
                </form>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    <h2 className="text-base font-bold text-slate-900 mb-3">
                        Registered Core Accounts
                    </h2>
                    <table className="w-full text-left border-collapse min-w-[640px]">
                        <thead>
                            <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                                <th className="py-2.5 pr-4">Account</th>
                                <th className="py-2.5 px-3">Role</th>
                                <th className="py-2.5 px-3">Status</th>
                                <th className="py-2.5 pl-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {accountRows.map((acc) => (
                                <AccountRow
                                    key={acc.id}
                                    account={acc}
                                    isSelf={acc.id === currentUserId}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
                <ServerPagination paginator={accounts} itemLabel="accounts" />
            </div>
        </AppLayout>
    );
}
