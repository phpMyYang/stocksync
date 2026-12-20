import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Banknote, Building2, Hash, KeyRound, User } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

export default function DepartmentsIndex({ departments = null, revealedPin = null }) {
    const [editingId, setEditingId] = useState(null);
    const departmentRows = Array.isArray(departments) ? departments : departments?.data || [];

    const form = useForm({
        name: '',
        code: '',
        contact_person: '',
        monthly_quota: '',
        custom_pin: '',
        is_active: true,
    });

    const startEdit = (dept) => {
        setEditingId(dept.id);
        form.setData({
            name: dept.name,
            code: dept.code,
            contact_person: dept.contact_person || '',
            monthly_quota: dept.monthly_quota !== null ? String(dept.monthly_quota) : '',
            custom_pin: '',
            is_active: !!dept.is_active,
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        form.reset();
    };

    const submit = (e) => {
        e.preventDefault();
        if (editingId) {
            form.put(`/head/departments/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            form.post('/head/departments', {
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
        }
    };

    const rotatePin = (dept) => {
        if (
            window.confirm(
                `Generate a new 6-digit Access PIN for ${dept.name}? The old PIN will stop working.`
            )
        ) {
            router.post(`/head/departments/${dept.id}/rotate-pin`, {}, { preserveScroll: true });
        }
    };

    const unlockPin = (dept) => {
        router.post(`/head/departments/${dept.id}/unlock-pin`, {}, { preserveScroll: true });
    };

    const archiveDept = (dept) => {
        if (window.confirm(`Move department "${dept.name}" to Recycle Bin?`)) {
            router.delete(`/head/departments/${dept.id}`, { preserveScroll: true });
        }
    };

    return (
        <AppLayout title="Department Directory & Access PINs">
            {revealedPin && (
                <div className="mb-6 rounded-xl bg-emerald-600 text-white p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs uppercase font-semibold text-emerald-100">
                            One-Time Department Access PIN ({revealedPin.department})
                        </p>
                        <p className="text-3xl font-mono font-extrabold tracking-widest mt-1">
                            {revealedPin.pin}
                        </p>
                        <p className="text-xs text-emerald-100 mt-1">
                            Valid until {revealedPin.expires_at}. Copy and share securely—this PIN
                            is hashed and will not be shown again.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(revealedPin.pin)}
                        className="rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 text-xs font-bold px-4 py-2 cursor-pointer"
                    >
                        Copy PIN
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                    onSubmit={submit}
                    className="rounded-xl bg-white border border-emerald-100 p-5 space-y-3 h-fit"
                >
                    <h2 className="text-base font-bold text-slate-900">
                        {editingId ? 'Edit Department' : 'Register Department'}
                    </h2>

                    <div>
                        <FieldLabel
                            icon={Building2}
                            required
                            value={form.data.name}
                            maxLength={150}
                        >
                            Department Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={150}
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            placeholder="e.g., Registrar Office"
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        {form.errors.name && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.name}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <FieldLabel icon={Hash} required value={form.data.code} maxLength={30}>
                                Code
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={30}
                                value={form.data.code}
                                onChange={(e) => form.setData('code', e.target.value)}
                                placeholder="REG"
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono uppercase"
                            />
                            {form.errors.code && (
                                <p className="text-xs text-rose-600 mt-1">{form.errors.code}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Banknote}>Monthly Quota (₱)</FieldLabel>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={form.data.monthly_quota}
                                onChange={(e) => form.setData('monthly_quota', e.target.value)}
                                placeholder="e.g., 5000.00"
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <FieldLabel icon={User} value={form.data.contact_person} maxLength={120}>
                            Contact Representative
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={120}
                            placeholder="e.g., Ms. Elena Cruz"
                            value={form.data.contact_person}
                            onChange={(e) => form.setData('contact_person', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>

                    {!editingId && (
                        <div>
                            <FieldLabel icon={KeyRound} value={form.data.custom_pin} maxLength={6}>
                                Custom 6-Digit PIN
                            </FieldLabel>
                            <input
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                value={form.data.custom_pin}
                                onChange={(e) => form.setData('custom_pin', e.target.value)}
                                placeholder="Auto 6 digits if blank"
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                            />
                            {form.errors.custom_pin && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {form.errors.custom_pin}
                                </p>
                            )}
                        </div>
                    )}

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600"
                        />
                        Active in Public Portal
                    </label>

                    <div className="flex gap-2 pt-1">
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                        >
                            {form.processing
                                ? 'Saving...'
                                : editingId
                                  ? 'Update Department'
                                  : 'Create & Generate PIN'}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                className="rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold px-3 py-2 cursor-pointer"
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                <div className="lg:col-span-2 rounded-xl bg-white border border-emerald-100 overflow-hidden h-fit">
                    <div className="p-5 overflow-x-auto">
                        <h2 className="text-base font-bold text-slate-900 mb-3">
                            Registered Departments
                        </h2>
                        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Department</th>
                                    <th className="py-2 px-3">PIN Security</th>
                                    <th className="py-2 px-3 text-right">Requests</th>
                                    <th className="py-2 pl-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {departmentRows.map((d) => (
                                    <tr key={d.id} className="border-t border-slate-100 align-top">
                                        <td className="py-3 pr-3">
                                            <div className="font-semibold text-slate-900">
                                                {d.name}{' '}
                                                <span className="font-mono text-[11px] text-emerald-700">
                                                    ({d.code})
                                                </span>
                                            </div>
                                            <div className="text-[11px] text-slate-500">
                                                {d.contact_person || 'No contact'}
                                                {d.monthly_quota
                                                    ? ` · Quota: ₱${Number(d.monthly_quota).toFixed(2)}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            {d.is_locked ? (
                                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold">
                                                    Locked until {d.pin_locked_until}
                                                </span>
                                            ) : d.is_pin_expired ? (
                                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                                                    PIN Expired
                                                </span>
                                            ) : (
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                                    Valid until {d.pin_expires_at || '-'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-3 px-3 text-right font-mono">
                                            {d.requisitions_count}
                                        </td>
                                        <td className="py-3 pl-3 text-right whitespace-nowrap space-x-1.5">
                                            <button
                                                type="button"
                                                onClick={() => rotatePin(d)}
                                                className="rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 font-semibold text-emerald-800 cursor-pointer"
                                            >
                                                Rotate PIN
                                            </button>
                                            {d.is_locked && (
                                                <button
                                                    type="button"
                                                    onClick={() => unlockPin(d)}
                                                    className="rounded border border-amber-300 bg-amber-50 px-2 py-1 font-semibold text-amber-800 cursor-pointer"
                                                >
                                                    Unlock
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => startEdit(d)}
                                                className="rounded border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-700 cursor-pointer"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => archiveDept(d)}
                                                className="rounded border border-rose-200 bg-rose-50 px-2 py-1 font-semibold text-rose-700 cursor-pointer"
                                            >
                                                Archive
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {departmentRows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No departments registered yet. Add one on the left to
                                            generate its Portal PIN.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <ServerPagination paginator={departments} itemLabel="departments" />
                </div>
            </div>
        </AppLayout>
    );
}
