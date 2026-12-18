import { useEffect, useRef, useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AppLayout from '../../../layouts/AppLayout';

export default function StockLedgerIndex({
    movements,
    products = [],
    suppliers = [],
    movementTypes = [],
    filters = {},
}) {
    const [productId, setProductId] = useState(filters.product_id || '');
    const [movementType, setMovementType] = useState(filters.movement_type || '');
    const [search, setSearch] = useState(filters.search || '');
    const firstRender = useRef(true);

    const stockInForm = useForm({
        product_id: products[0]?.id || '',
        supplier_id: '',
        quantity: '1',
        unit_cost: '',
        reference_number: '',
        remarks: '',
    });

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const t = setTimeout(() => {
            router.get(
                '/head/inventory/ledger',
                {
                    product_id: productId || undefined,
                    movement_type: movementType || undefined,
                    search: search || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 350);
        return () => clearTimeout(t);
    }, [productId, movementType, search]);

    const submitStockIn = (e) => {
        e.preventDefault();
        stockInForm.post('/head/inventory/stock-in', {
            preserveScroll: true,
            onSuccess: () =>
                stockInForm.reset('quantity', 'unit_cost', 'reference_number', 'remarks'),
        });
    };

    const rows = movements?.data || [];

    return (
        <AppLayout title="Digital Stock Card & Stock-In Receiving">
            <form
                onSubmit={submitStockIn}
                className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 space-y-3"
            >
                <h2 className="text-base font-bold text-slate-900">Record Stock-In Delivery</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    <div className="lg:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Product
                        </label>
                        <select
                            required
                            value={stockInForm.data.product_id}
                            onChange={(e) => stockInForm.setData('product_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.sku} — {p.name} (Stock: {p.stock_quantity})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Supplier
                        </label>
                        <select
                            value={stockInForm.data.supplier_id}
                            onChange={(e) => stockInForm.setData('supplier_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="">-- Direct / None --</option>
                            {suppliers.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Quantity (+)
                        </label>
                        <input
                            type="number"
                            min="1"
                            required
                            value={stockInForm.data.quantity}
                            onChange={(e) => stockInForm.setData('quantity', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Unit Cost (₱)
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={stockInForm.data.unit_cost}
                            onChange={(e) => stockInForm.setData('unit_cost', e.target.value)}
                            placeholder="Optional"
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            DR / Invoice #
                        </label>
                        <input
                            type="text"
                            value={stockInForm.data.reference_number}
                            onChange={(e) =>
                                stockInForm.setData('reference_number', e.target.value)
                            }
                            placeholder="Auto if blank"
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                        type="text"
                        value={stockInForm.data.remarks}
                        onChange={(e) => stockInForm.setData('remarks', e.target.value)}
                        placeholder="Delivery remarks (optional)..."
                        className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <button
                        type="submit"
                        disabled={stockInForm.processing || products.length === 0}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {stockInForm.processing ? 'Recording...' : '+ Record Stock-In'}
                    </button>
                </div>
            </form>

            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                >
                    <option value="">All Products</option>
                    {products.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.sku} — {p.name}
                        </option>
                    ))}
                </select>
                <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                >
                    <option value="">All Movement Types</option>
                    {movementTypes.map((m) => (
                        <option key={m.value} value={m.value}>
                            {m.label}
                        </option>
                    ))}
                </select>
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Ref # or remarks..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 p-5 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                    <thead>
                        <tr className="border-b border-slate-200 uppercase text-slate-500">
                            <th className="py-2 pr-3">Date</th>
                            <th className="py-2 px-3">Product</th>
                            <th className="py-2 px-3">Type / Ref</th>
                            <th className="py-2 px-3 text-right">Change</th>
                            <th className="py-2 px-3 text-right">Before → After</th>
                            <th className="py-2 pl-3">Performed By / Remarks</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((m) => (
                            <tr key={m.id} className="border-t border-slate-100 align-top">
                                <td className="py-2.5 pr-3 whitespace-nowrap text-slate-500">
                                    {String(m.created_at).replace('T', ' ').slice(0, 19)}
                                </td>
                                <td className="py-2.5 px-3">
                                    <div className="font-semibold text-slate-900">
                                        {m.product?.name}
                                    </div>
                                    <div className="font-mono text-[11px] text-slate-400">
                                        {m.product?.sku}
                                    </div>
                                </td>
                                <td className="py-2.5 px-3">
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold uppercase">
                                        {String(m.movement_type).replaceAll('_', ' ')}
                                    </span>
                                    <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                                        {m.reference_number || '-'}
                                    </div>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono font-bold">
                                    <span
                                        className={
                                            m.quantity_change > 0
                                                ? 'text-emerald-700'
                                                : 'text-rose-700'
                                        }
                                    >
                                        {m.quantity_change > 0
                                            ? `+${m.quantity_change}`
                                            : m.quantity_change}
                                    </span>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                                    {m.balance_before} → <strong>{m.balance_after}</strong>
                                </td>
                                <td className="py-2.5 pl-3 text-slate-600">
                                    <div className="font-medium text-slate-800">
                                        {m.performer?.name || 'System'}
                                        {m.supplier?.name ? ` · ${m.supplier.name}` : ''}
                                    </div>
                                    {m.remarks && (
                                        <div className="text-[11px] text-slate-500">
                                            {m.remarks}
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={6} className="py-6 text-center text-sm text-slate-500">
                                    No stock ledger entries yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {movements?.links?.length > 3 && (
                    <div className="mt-4 flex flex-wrap gap-1.5 justify-end">
                        {movements.links.map((link, idx) =>
                            link.url ? (
                                <Link
                                    key={idx}
                                    href={link.url}
                                    preserveState
                                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                                        link.active
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white text-slate-700 border-slate-300'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ) : (
                                <span
                                    key={idx}
                                    className="px-2.5 py-1 rounded text-xs text-slate-400 border border-slate-200"
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            )
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
