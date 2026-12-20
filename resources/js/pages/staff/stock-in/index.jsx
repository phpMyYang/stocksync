import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    FileText,
    Hash,
    MessageSquareWarning,
    Package,
    Search,
    StickyNote,
    Truck,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

export default function StaffStockInIndex({
    productOptions = [],
    products,
    suppliers = [],
    adjustmentTypes = [],
    myMovements,
    myAdjustments,
    search: initialSearch = '',
}) {
    const [search, setSearch] = useState(initialSearch);
    const productRows = Array.isArray(products) ? products : products?.data || [];
    const selectProducts = productOptions.length > 0 ? productOptions : productRows;
    const movementRows = Array.isArray(myMovements) ? myMovements : myMovements?.data || [];
    const adjustmentRows = Array.isArray(myAdjustments) ? myAdjustments : myAdjustments?.data || [];

    const receiveForm = useForm({
        product_id: '',
        supplier_id: '',
        quantity: '1',
        unit_cost: '',
        reference_number: '',
        remarks: '',
    });

    const adjForm = useForm({
        product_id: '',
        adjustment_type: '',
        direction: 'out',
        quantity: '1',
        reason: '',
    });

    const filterCatalog = (e) => {
        e.preventDefault();
        router.get('/staff/stock-in', search.trim() ? { search: search.trim() } : {}, {
            preserveState: true,
            replace: true,
        });
    };

    const submitReceive = (e) => {
        e.preventDefault();
        receiveForm.post('/staff/stock-in/receive', {
            preserveScroll: true,
            onSuccess: () =>
                receiveForm.reset('quantity', 'unit_cost', 'reference_number', 'remarks'),
        });
    };

    const submitAdjustment = (e) => {
        e.preventDefault();
        adjForm.post('/staff/stock-in/adjustments', {
            preserveScroll: true,
            onSuccess: () => adjForm.reset('quantity', 'reason'),
        });
    };

    return (
        <AppLayout title="Stock-In Receiving & Low-Stock Monitor">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <form
                    onSubmit={submitReceive}
                    className="rounded-xl bg-white border border-emerald-100 p-5 space-y-3"
                >
                    <h2 className="text-base font-bold text-slate-900">
                        Encode Supplier Delivery (Stock-In)
                    </h2>
                    <div>
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <select
                            required
                            value={receiveForm.data.product_id}
                            onChange={(e) => receiveForm.setData('product_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="" disabled>
                                Select product...
                            </option>
                            {selectProducts.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.sku} — {p.name} (Stock: {p.stock_quantity})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <FieldLabel icon={Truck}>Supplier</FieldLabel>
                            <select
                                value={receiveForm.data.supplier_id}
                                onChange={(e) => receiveForm.setData('supplier_id', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                            >
                                <option value="">Select supplier...</option>
                                {suppliers.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <FieldLabel icon={Hash} required>
                                Quantity (+)
                            </FieldLabel>
                            <input
                                type="number"
                                min="1"
                                required
                                placeholder="e.g., 20"
                                value={receiveForm.data.quantity}
                                onChange={(e) => receiveForm.setData('quantity', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <FieldLabel
                                icon={FileText}
                                value={receiveForm.data.reference_number}
                                maxLength={100}
                            >
                                DR / Reference #
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={100}
                                value={receiveForm.data.reference_number}
                                onChange={(e) =>
                                    receiveForm.setData('reference_number', e.target.value)
                                }
                                placeholder="Auto if blank"
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                            />
                        </div>
                        <div>
                            <FieldLabel
                                icon={StickyNote}
                                value={receiveForm.data.remarks}
                                maxLength={500}
                            >
                                Remarks
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={500}
                                placeholder="Delivery notes..."
                                value={receiveForm.data.remarks}
                                onChange={(e) => receiveForm.setData('remarks', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={receiveForm.processing || selectProducts.length === 0}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {receiveForm.processing ? 'Saving...' : '+ Encode Delivery'}
                    </button>
                </form>

                <form
                    onSubmit={submitAdjustment}
                    className="rounded-xl bg-white border border-emerald-100 p-5 space-y-3"
                >
                    <h2 className="text-base font-bold text-slate-900">
                        Report Damaged / Missing Item (Head Approval)
                    </h2>
                    <div>
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <select
                            required
                            value={adjForm.data.product_id}
                            onChange={(e) => adjForm.setData('product_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="" disabled>
                                Select product...
                            </option>
                            {selectProducts.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.sku} — {p.name} (Stock: {p.stock_quantity})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <FieldLabel icon={AlertTriangle} required>
                                Issue Type
                            </FieldLabel>
                            <select
                                required
                                value={adjForm.data.adjustment_type}
                                onChange={(e) => adjForm.setData('adjustment_type', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                            >
                                <option value="" disabled>
                                    Select issue type...
                                </option>
                                {adjustmentTypes.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <FieldLabel icon={Hash} required>
                                Quantity
                            </FieldLabel>
                            <input
                                type="number"
                                min="1"
                                required
                                placeholder="1"
                                value={adjForm.data.quantity}
                                onChange={(e) => adjForm.setData('quantity', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <FieldLabel
                            icon={MessageSquareWarning}
                            required
                            value={adjForm.data.reason}
                            maxLength={500}
                        >
                            Reason
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            minLength={5}
                            maxLength={500}
                            value={adjForm.data.reason}
                            onChange={(e) => adjForm.setData('reason', e.target.value)}
                            placeholder="Explain what happened..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={adjForm.processing || selectProducts.length === 0}
                        className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        Submit for Head Approval
                    </button>
                </form>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 mb-6 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
                        <h2 className="text-base font-bold text-slate-900">
                            Current Stock Levels (Low Stock First)
                        </h2>
                        <form onSubmit={filterCatalog} className="flex items-end gap-2">
                            <div>
                                <FieldLabel icon={Search} size="xs">
                                    Filter Catalog
                                </FieldLabel>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search SKU or name..."
                                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs"
                                />
                            </div>
                            <button
                                type="submit"
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold cursor-pointer"
                            >
                                Find
                            </button>
                        </form>
                    </div>
                    <table className="w-full text-left border-collapse min-w-[600px] text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 uppercase text-slate-500">
                                <th className="py-2 pr-3">SKU</th>
                                <th className="py-2 px-3">Product</th>
                                <th className="py-2 px-3">Category</th>
                                <th className="py-2 pl-3 text-right">On-Hand / Min</th>
                            </tr>
                        </thead>
                        <tbody>
                            {productRows.map((p) => (
                                <tr key={p.id} className="border-t border-slate-100">
                                    <td className="py-2.5 pr-3 font-mono">{p.sku}</td>
                                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                                        {p.name}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500">
                                        {p.category?.name}
                                    </td>
                                    <td className="py-2.5 pl-3 text-right font-mono">
                                        <span
                                            className={`px-2 py-0.5 rounded-full font-bold ${
                                                p.stock_quantity <= p.min_stock_level
                                                    ? 'bg-rose-100 text-rose-700'
                                                    : 'bg-emerald-100 text-emerald-800'
                                            }`}
                                        >
                                            {p.stock_quantity} / {p.min_stock_level}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                            {productRows.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={4}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        No matching products found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <ServerPagination
                    paginator={products}
                    pageName="products_page"
                    perPageParam="products_per_page"
                    itemLabel="products"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden flex flex-col justify-between">
                    <div className="p-5">
                        <h3 className="text-sm font-bold text-slate-900 mb-2">
                            My Recent Stock-In Encodings
                        </h3>
                        <ul className="divide-y divide-slate-100 text-xs">
                            {movementRows.map((m) => (
                                <li key={m.id} className="py-2 flex justify-between gap-2">
                                    <span>
                                        <strong>{m.product?.name}</strong> ({m.reference_number})
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700">
                                        +{m.quantity_change}
                                    </span>
                                </li>
                            ))}
                            {movementRows.length === 0 && (
                                <li className="py-3 text-slate-400">No deliveries encoded yet.</li>
                            )}
                        </ul>
                    </div>
                    <ServerPagination
                        paginator={myMovements}
                        pageName="movements_page"
                        perPageParam="movements_per_page"
                        itemLabel="deliveries"
                        compact
                    />
                </div>

                <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden flex flex-col justify-between">
                    <div className="p-5">
                        <h3 className="text-sm font-bold text-slate-900 mb-2">
                            My Submitted Adjustment Requests
                        </h3>
                        <ul className="divide-y divide-slate-100 text-xs">
                            {adjustmentRows.map((a) => (
                                <li key={a.id} className="py-2 flex justify-between gap-2">
                                    <span>
                                        <strong>{a.product?.name}</strong> ({a.quantity_delta}) —{' '}
                                        {a.reason}
                                    </span>
                                    <span className="uppercase font-semibold text-slate-600">
                                        {a.status}
                                    </span>
                                </li>
                            ))}
                            {adjustmentRows.length === 0 && (
                                <li className="py-3 text-slate-400">No adjustment requests yet.</li>
                            )}
                        </ul>
                    </div>
                    <ServerPagination
                        paginator={myAdjustments}
                        pageName="adjustments_page"
                        perPageParam="adjustments_per_page"
                        itemLabel="requests"
                        compact
                    />
                </div>
            </div>
        </AppLayout>
    );
}
