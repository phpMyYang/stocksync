import { useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { formatCurrency } from '../../../lib/format';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    Banknote,
    Building2,
    Copy,
    Hash,
    KeyRound,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Unlock,
    User,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function DepartmentsIndex({ departments = null, revealedPin = null }) {
    const [editingId, setEditingId] = useState(null);
    const confirm = useConfirm();
    const departmentRows = Array.isArray(departments) ? departments : departments?.data || [];
    const rowOffset = getRowOffset(departments);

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

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: editingId ? 'Update Department Details?' : 'Register New Department?',
            message: editingId
                ? 'Save these changes to the department record?'
                : 'A 6-digit Portal Access PIN will be generated for this department.',
            confirmLabel: editingId ? 'Update Department' : 'Create & Generate PIN',
            tone: 'emerald',
            details: [
                { label: 'Department', value: form.data.name },
                { label: 'Code', value: form.data.code },
            ],
        });
        if (!ok) return;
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

    const rotatePin = async (dept) => {
        const ok = await confirm({
            title: 'Rotate Department Access PIN?',
            message:
                'A new 6-digit PIN will be generated and the old PIN will stop working immediately.',
            confirmLabel: 'Rotate PIN',
            tone: 'amber',
            details: [{ label: 'Department', value: `${dept.code} — ${dept.name}` }],
        });
        if (!ok) return;
        router.post(`/head/departments/${dept.id}/rotate-pin`, {}, { preserveScroll: true });
    };

    const unlockPin = async (dept) => {
        const ok = await confirm({
            title: 'Unlock Department PIN?',
            message: 'This clears the current lockout and resets failed PIN attempts.',
            confirmLabel: 'Unlock PIN',
            tone: 'amber',
            details: [{ label: 'Department', value: `${dept.code} — ${dept.name}` }],
        });
        if (!ok) return;
        router.post(`/head/departments/${dept.id}/unlock-pin`, {}, { preserveScroll: true });
    };

    const archiveDept = async (dept) => {
        const ok = await confirm({
            title: 'Archive Department to Recycle Bin?',
            message: 'This department will be archived and removed from active portal selection.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [{ label: 'Department', value: `${dept.code} — ${dept.name}` }],
        });
        if (!ok) return;
        router.delete(`/head/departments/${dept.id}`, { preserveScroll: true });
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
                        className="ss-btn bg-white text-emerald-800 hover:bg-emerald-50 font-bold"
                    >
                        <Copy className="h-3.5 w-3.5" />
                        Copy PIN
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="ss-card p-5 space-y-4 h-fit">
                    <CardHeader
                        icon={editingId ? Pencil : Plus}
                        title={editingId ? 'Edit Department' : 'Register Department'}
                        tone={editingId ? 'amber' : 'emerald'}
                        bordered={false}
                    />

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
                            className="ss-input"
                        />
                        {form.errors.name && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.name}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                                className="ss-input font-mono uppercase"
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
                                className="ss-input font-mono"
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
                            className="ss-input"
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
                                className="ss-input font-mono tracking-widest"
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
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {editingId ? (
                                <Save className="h-3.5 w-3.5" />
                            ) : (
                                <Plus className="h-3.5 w-3.5" />
                            )}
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
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                <div className="lg:col-span-2 ss-card overflow-hidden h-fit">
                    <CardHeader
                        icon={Building2}
                        title="Registered Departments"
                        subtitle="Active campus departments, PIN security, and requisition counts"
                        tone="emerald"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Department</th>
                                        <th>PIN Security</th>
                                        <th className="text-right">Requests</th>
                                        <th className="ss-sticky-action-th">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {departmentRows.map((d, idx) => (
                                        <tr key={d.id} className="align-top">
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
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
                                                        ? ` · Quota: ${formatCurrency(d.monthly_quota)}`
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
                                            <td className="py-3 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'rotate',
                                                            label: 'Rotate PIN',
                                                            icon: RefreshCw,
                                                            tone: 'emerald',
                                                            onClick: () => rotatePin(d),
                                                        },
                                                        {
                                                            key: 'unlock',
                                                            label: 'Unlock PIN',
                                                            icon: Unlock,
                                                            tone: 'amber',
                                                            hidden: !d.is_locked,
                                                            onClick: () => unlockPin(d),
                                                        },
                                                        {
                                                            key: 'edit',
                                                            label: 'Edit Department',
                                                            icon: Pencil,
                                                            tone: 'default',
                                                            onClick: () => startEdit(d),
                                                        },
                                                        {
                                                            key: 'archive',
                                                            label: 'Archive to Recycle Bin',
                                                            icon: Archive,
                                                            tone: 'rose',
                                                            onClick: () => archiveDept(d),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {departmentRows.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Building2}
                                                    tone="blue"
                                                    title="No departments registered yet"
                                                    description="Register a campus department using the form on the left to automatically generate its Portal PIN."
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination paginator={departments} itemLabel="departments" />
                </div>
            </div>
        </AppLayout>
    );
}
