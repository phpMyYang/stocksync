import { useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    Building2,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Plus,
    Save,
    Truck,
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

export default function SuppliersIndex({ suppliers = null }) {
    const [editingId, setEditingId] = useState(null);
    const confirm = useConfirm();
    const supplierRows = Array.isArray(suppliers) ? suppliers : suppliers?.data || [];
    const rowOffset = getRowOffset(suppliers);

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: '',
        contact_person: '',
        email: '',
        phone: '',
        address: '',
        is_active: true,
    });

    const startEdit = (sup) => {
        setEditingId(sup.id);
        setData({
            name: sup.name,
            contact_person: sup.contact_person || '',
            email: sup.email || '',
            phone: sup.phone || '',
            address: sup.address || '',
            is_active: !!sup.is_active,
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: editingId ? 'Update Supplier Details?' : 'Add New Supplier?',
            message: editingId
                ? 'Save these changes to the supplier directory record?'
                : 'Register this supplier for future stock-in deliveries?',
            confirmLabel: editingId ? 'Update Supplier' : 'Add Supplier',
            tone: 'emerald',
            details: [
                { label: 'Supplier', value: data.name },
                ...(data.contact_person ? [{ label: 'Contact', value: data.contact_person }] : []),
            ],
        });
        if (!ok) return;
        if (editingId) {
            put(`/head/inventory/suppliers/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            post('/head/inventory/suppliers', {
                preserveScroll: true,
                onSuccess: () => reset(),
            });
        }
    };

    const archive = async (sup) => {
        const ok = await confirm({
            title: 'Archive Supplier to Recycle Bin?',
            message: 'This supplier will be moved to the Recycle Bin.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [{ label: 'Supplier', value: sup.name }],
        });
        if (!ok) return;
        router.delete(`/head/inventory/suppliers/${sup.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout title="Supplier Directory">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="ss-card p-5 space-y-4 h-fit">
                    <CardHeader
                        icon={editingId ? Pencil : Truck}
                        title={editingId ? 'Edit Supplier' : 'Add Supplier'}
                        tone={editingId ? 'amber' : 'emerald'}
                        bordered={false}
                    />

                    <div>
                        <FieldLabel icon={Building2} required value={data.name} maxLength={150}>
                            Company / Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={150}
                            placeholder="e.g., National Book Store Supply"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="ss-input"
                        />
                        {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <FieldLabel icon={User} value={data.contact_person} maxLength={120}>
                            Contact Person
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={120}
                            placeholder="e.g., Roberto Mendoza"
                            value={data.contact_person}
                            onChange={(e) => setData('contact_person', e.target.value)}
                            className="ss-input"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <FieldLabel icon={Mail} value={data.email} maxLength={150}>
                                Email
                            </FieldLabel>
                            <input
                                type="email"
                                maxLength={150}
                                placeholder="sales@supplier.com"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Phone} value={data.phone} maxLength={40}>
                                Phone
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={40}
                                placeholder="+63 917 000 0000"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                    </div>

                    <div>
                        <FieldLabel icon={MapPin} value={data.address} maxLength={500}>
                            Address
                        </FieldLabel>
                        <textarea
                            rows={2}
                            maxLength={500}
                            placeholder="Street, Barangay, City / Province"
                            value={data.address}
                            onChange={(e) => setData('address', e.target.value)}
                            className="ss-textarea"
                        />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600"
                        />
                        Active Supplier
                    </label>

                    <div className="flex gap-2 pt-1">
                        <button
                            type="submit"
                            disabled={processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {editingId ? (
                                <Save className="h-3.5 w-3.5" />
                            ) : (
                                <Plus className="h-3.5 w-3.5" />
                            )}
                            {processing
                                ? 'Saving...'
                                : editingId
                                  ? 'Update Supplier'
                                  : 'Add Supplier'}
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
                        title="Registered Suppliers"
                        subtitle="Accredited vendors and stock-in delivery counts"
                        tone="emerald"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[600px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Supplier</th>
                                        <th>Contact</th>
                                        <th>Deliveries</th>
                                        <th className="ss-sticky-action-th">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {supplierRows.map((sup, idx) => (
                                        <tr key={sup.id} className="align-top">
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-3 pr-3">
                                                <div className="font-semibold text-slate-900">
                                                    {sup.name}
                                                </div>
                                                {sup.address && (
                                                    <div className="text-[11px] text-slate-500">
                                                        {sup.address}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 text-slate-600">
                                                <div>{sup.contact_person || '-'}</div>
                                                <div className="text-[11px] text-slate-400">
                                                    {[sup.phone, sup.email]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 font-mono">
                                                {sup.stock_movements_count ?? 0}
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'edit',
                                                            label: 'Edit Supplier',
                                                            icon: Pencil,
                                                            tone: 'default',
                                                            onClick: () => startEdit(sup),
                                                        },
                                                        {
                                                            key: 'archive',
                                                            label: 'Archive to Recycle Bin',
                                                            icon: Archive,
                                                            tone: 'rose',
                                                            onClick: () => archive(sup),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {supplierRows.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Truck}
                                                    tone="blue"
                                                    title="No suppliers registered yet"
                                                    description="Add an accredited supplier on the left to link vendor deliveries in the Stock Card Ledger."
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination paginator={suppliers} itemLabel="suppliers" />
                </div>
            </div>
        </AppLayout>
    );
}
