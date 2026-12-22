import { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Building2,
    ClipboardPlus,
    FileText,
    Hash,
    Package,
    Plus,
    Send,
    Trash2,
    User,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import PremiumSelect from '../ui/PremiumSelect';
import { useConfirm } from '../ui/ConfirmationModal';

export default function WalkInRequisitionForm({ departments = [], officeSupplies = [] }) {
    const [departmentId, setDepartmentId] = useState('');
    const [requesterName, setRequesterName] = useState('');
    const [purpose, setPurpose] = useState('');
    const [selectedProductId, setSelectedProductId] = useState('');
    const [qty, setQty] = useState('1');
    const [items, setItems] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const confirm = useConfirm();

    const departmentOptions = useMemo(
        () =>
            departments.map((d) => ({
                value: d.id,
                label: d.name,
                badge: d.code,
                keywords: d.code,
            })),
        [departments]
    );

    const supplyOptions = useMemo(
        () =>
            officeSupplies.map((p) => ({
                value: p.id,
                label: p.name,
                sublabel: `SKU: ${p.sku}`,
                badge: `${p.stock_quantity} ${p.unit_of_measure}`,
                keywords: `${p.sku} ${p.unit_of_measure}`,
            })),
        [officeSupplies]
    );

    const addItem = () => {
        if (!selectedProductId || Number(qty) < 1) return;
        const prod = officeSupplies.find((p) => p.id === selectedProductId);
        if (!prod) return;

        setItems((prev) => {
            const exists = prev.find((i) => i.product_id === prod.id);
            if (exists) {
                return prev.map((i) =>
                    i.product_id === prod.id ? { ...i, quantity: i.quantity + Number(qty) } : i
                );
            }
            return [
                ...prev,
                {
                    product_id: prod.id,
                    name: prod.name,
                    unit: prod.unit_of_measure,
                    quantity: Number(qty),
                },
            ];
        });
        setQty('1');
    };

    const removeItem = (productId) => {
        setItems((prev) => prev.filter((i) => i.product_id !== productId));
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!departmentId || !requesterName.trim() || items.length === 0) return;
        const dept = departments.find((d) => String(d.id) === String(departmentId));
        const totalQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
        const ok = await confirm({
            title: 'Submit Walk-In Requisition?',
            message: 'This request will enter the Operations Head approval queue as Pending.',
            confirmLabel: 'Submit Request',
            tone: 'emerald',
            details: [
                { label: 'Department', value: dept ? `${dept.code} — ${dept.name}` : '-' },
                { label: 'Requester', value: requesterName },
                { label: 'Items', value: `${items.length} line(s) · ${totalQty} total qty` },
            ],
        });
        if (!ok) return;
        setSubmitting(true);

        router.post(
            '/staff/requisitions/walk-in',
            {
                department_id: departmentId,
                requester_name: requesterName,
                purpose: purpose || null,
                items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDepartmentId('');
                    setSelectedProductId('');
                    setRequesterName('');
                    setPurpose('');
                    setItems([]);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <form onSubmit={submit} className="ss-card overflow-hidden mb-6">
            <CardHeader
                icon={ClipboardPlus}
                title="Encode Walk-In Department Request"
                subtitle="Walk-in requests still enter Head's Approval Queue as Pending before supplies can be released."
                tone="emerald"
            />
            <div className="ss-card-body space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                        <FieldLabel icon={Building2} required>
                            Department
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={departmentId}
                            onChange={setDepartmentId}
                            options={departmentOptions}
                            placeholder="Select department..."
                            searchPlaceholder="Search department or code..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={User} required value={requesterName} maxLength={150}>
                            Requester Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={150}
                            value={requesterName}
                            onChange={(e) => setRequesterName(e.target.value)}
                            placeholder="Faculty / Office staff name"
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={FileText} value={purpose} maxLength={500}>
                            Purpose
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={500}
                            value={purpose}
                            onChange={(e) => setPurpose(e.target.value)}
                            placeholder="e.g., Monthly office restock"
                            className="ss-input"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-7">
                        <FieldLabel icon={Package} required>
                            Office Supply
                        </FieldLabel>
                        <PremiumSelect
                            searchable
                            value={selectedProductId}
                            onChange={setSelectedProductId}
                            options={supplyOptions}
                            placeholder="Select office supply..."
                            searchPlaceholder="Search supply name or SKU..."
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <FieldLabel icon={Hash} required>
                            Qty
                        </FieldLabel>
                        <input
                            type="number"
                            min="1"
                            max="500"
                            placeholder="1"
                            value={qty}
                            onChange={(e) => setQty(e.target.value)}
                            className="ss-input font-mono"
                        />
                    </div>
                    <div className="sm:col-span-3">
                        <button
                            type="button"
                            disabled={!selectedProductId}
                            onClick={addItem}
                            className="ss-btn w-full border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Add Item
                        </button>
                    </div>
                </div>

                {items.length > 0 && (
                    <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                        {items.map((i) => (
                            <div
                                key={i.product_id}
                                className="px-3.5 py-2.5 flex items-center justify-between"
                            >
                                <span>
                                    <strong>{i.name}</strong> — {i.quantity} {i.unit}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => removeItem(i.product_id)}
                                    title="Remove item"
                                    aria-label={`Remove ${i.name}`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={submitting || items.length === 0 || departments.length === 0}
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Submitting...' : 'Submit Walk-In Request for Head Approval'}
                </button>
            </div>
        </form>
    );
}
