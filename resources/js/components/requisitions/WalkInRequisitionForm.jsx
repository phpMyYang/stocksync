import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Building2, FileText, Hash, Package, User } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';

export default function WalkInRequisitionForm({ departments = [], officeSupplies = [] }) {
    const [departmentId, setDepartmentId] = useState('');
    const [requesterName, setRequesterName] = useState('');
    const [purpose, setPurpose] = useState('');
    const [selectedProductId, setSelectedProductId] = useState('');
    const [qty, setQty] = useState('1');
    const [items, setItems] = useState([]);
    const [submitting, setSubmitting] = useState(false);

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

    const submit = (e) => {
        e.preventDefault();
        if (!departmentId || !requesterName.trim() || items.length === 0) return;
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
                    setRequesterName('');
                    setPurpose('');
                    setItems([]);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <form
            onSubmit={submit}
            className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 space-y-4"
        >
            <div>
                <h2 className="text-base font-bold text-slate-900">
                    Encode Walk-In Department Request
                </h2>
                <p className="text-xs text-slate-500">
                    Walk-in requests still enter Head&rsquo;s Approval Queue as Pending before
                    supplies can be released.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                    <FieldLabel icon={Building2} required>
                        Department
                    </FieldLabel>
                    <select
                        required
                        value={departmentId}
                        onChange={(e) => setDepartmentId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                        <option value="" disabled>
                            Select department...
                        </option>
                        {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.code} — {d.name}
                            </option>
                        ))}
                    </select>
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
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-end gap-2">
                <div className="flex-1 min-w-[200px]">
                    <FieldLabel icon={Package} required>
                        Office Supply
                    </FieldLabel>
                    <select
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                        <option value="" disabled>
                            Select office supply...
                        </option>
                        {officeSupplies.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.sku} — {p.name} (On-hand: {p.stock_quantity} {p.unit_of_measure})
                            </option>
                        ))}
                    </select>
                </div>
                <div className="w-24">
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
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                </div>
                <button
                    type="button"
                    onClick={addItem}
                    className="rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-3.5 py-2 cursor-pointer"
                >
                    + Add Item
                </button>
            </div>

            {items.length > 0 && (
                <div className="rounded-lg border border-slate-200 divide-y divide-slate-100 text-xs">
                    {items.map((i) => (
                        <div
                            key={i.product_id}
                            className="px-3 py-2 flex items-center justify-between"
                        >
                            <span>
                                <strong>{i.name}</strong> — {i.quantity} {i.unit}
                            </span>
                            <button
                                type="button"
                                onClick={() => removeItem(i.product_id)}
                                className="text-rose-600 font-semibold cursor-pointer"
                            >
                                Remove
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <button
                type="submit"
                disabled={submitting || items.length === 0 || departments.length === 0}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
            >
                {submitting ? 'Submitting...' : 'Submit Walk-In Request for Head Approval'}
            </button>
        </form>
    );
}
