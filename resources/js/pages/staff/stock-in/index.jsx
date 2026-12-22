import { useMemo, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Boxes,
    FileText,
    Hash,
    History,
    MessageSquareWarning,
    Package,
    PackagePlus,
    Search,
    Send,
    StickyNote,
    Truck,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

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
    const confirm = useConfirm();
    const productRows = Array.isArray(products) ? products : products?.data || [];
    const productRowOffset = getRowOffset(products);
    const selectProducts = productOptions.length > 0 ? productOptions : productRows;
    const movementRows = Array.isArray(myMovements) ? myMovements : myMovements?.data || [];
    const adjustmentRows = Array.isArray(myAdjustments) ? myAdjustments : myAdjustments?.data || [];

    const productSelectOptions = useMemo(
        () =>
            selectProducts.map((p) => ({
                value: p.id,
                label: p.name,
                sublabel: `SKU: ${p.sku}`,
                badge: `Stock: ${p.stock_quantity}`,
                keywords: p.sku,
            })),
        [selectProducts]
    );

    const supplierSelectOptions = useMemo(
        () => [
            { value: '', label: 'Direct / No Supplier' },
            ...suppliers.map((s) => ({ value: s.id, label: s.name })),
        ],
        [suppliers]
    );

    const adjustmentTypeOptions = useMemo(
        () => adjustmentTypes.map((t) => ({ value: t.value, label: t.label })),
        [adjustmentTypes]
    );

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

    const submitReceive = async (e) => {
        e.preventDefault();
        const prod = selectProducts.find(
            (p) => String(p.id) === String(receiveForm.data.product_id)
        );
        const ok = await confirm({
            title: 'Encode Supplier Delivery (Stock-In)?',
            message:
                'This will immediately add the received quantity to product stock and log a ledger entry.',
            confirmLabel: 'Encode Delivery',
            tone: 'emerald',
            details: [
                { label: 'Product', value: prod ? `${prod.sku} — ${prod.name}` : '-' },
                { label: 'Quantity', value: `+${receiveForm.data.quantity}` },
                {
                    label: 'Reference #',
                    value: receiveForm.data.reference_number || 'Auto-generated',
                },
            ],
        });
        if (!ok) return;
        receiveForm.post('/staff/stock-in/receive', {
            preserveScroll: true,
            onSuccess: () =>
                receiveForm.reset('quantity', 'unit_cost', 'reference_number', 'remarks'),
        });
    };

    const submitAdjustment = async (e) => {
        e.preventDefault();
        const prod = selectProducts.find((p) => String(p.id) === String(adjForm.data.product_id));
        const ok = await confirm({
            title: 'Submit Stock Adjustment for Head Approval?',
            message:
                'This damage/missing item report will be sent to the Operations Head for review.',
            confirmLabel: 'Submit Report',
            tone: 'amber',
            details: [
                { label: 'Product', value: prod ? `${prod.sku} — ${prod.name}` : '-' },
                { label: 'Issue Type', value: adjForm.data.adjustment_type },
                { label: 'Quantity', value: `-${adjForm.data.quantity}` },
            ],
        });
        if (!ok) return;
        adjForm.post('/staff/stock-in/adjustments', {
            preserveScroll: true,
            onSuccess: () => adjForm.reset('quantity', 'reason'),
        });
    };

    return (
        <AppLayout title="Stock-In Receiving & Low-Stock Monitor">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <form onSubmit={submitReceive} className="ss-card p-5 space-y-4">
                    <CardHeader
                        icon={PackagePlus}
                        title="Encode Supplier Delivery (Stock-In)"
                        tone="emerald"
                        bordered={false}
                    />
                    <div>
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={receiveForm.data.product_id}
                            onChange={(val) => receiveForm.setData('product_id', val)}
                            options={productSelectOptions}
                            placeholder="Select product..."
                            searchPlaceholder="Search product name or SKU..."
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <FieldLabel icon={Truck}>Supplier</FieldLabel>
                            <PremiumSelect
                                searchable
                                clearable
                                value={receiveForm.data.supplier_id}
                                onChange={(val) => receiveForm.setData('supplier_id', val)}
                                options={supplierSelectOptions}
                                placeholder="Select supplier..."
                                searchPlaceholder="Search supplier..."
                            />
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
                                className="ss-input font-mono"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                                className="ss-input font-mono"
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
                                className="ss-input"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={receiveForm.processing || selectProducts.length === 0}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <PackagePlus className="h-3.5 w-3.5" />
                        {receiveForm.processing ? 'Saving...' : 'Encode Delivery'}
                    </button>
                </form>

                <form onSubmit={submitAdjustment} className="ss-card p-5 space-y-4">
                    <CardHeader
                        icon={AlertTriangle}
                        title="Report Damaged / Missing Item (Head Approval)"
                        tone="amber"
                        bordered={false}
                    />
                    <div>
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={adjForm.data.product_id}
                            onChange={(val) => adjForm.setData('product_id', val)}
                            options={productSelectOptions}
                            placeholder="Select product..."
                            searchPlaceholder="Search product name or SKU..."
                        />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <FieldLabel icon={AlertTriangle} required>
                                Issue Type
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable={false}
                                value={adjForm.data.adjustment_type}
                                onChange={(val) => adjForm.setData('adjustment_type', val)}
                                options={adjustmentTypeOptions}
                                placeholder="Select issue type..."
                            />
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
                                className="ss-input font-mono"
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
                            className="ss-input"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={adjForm.processing || selectProducts.length === 0}
                        className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                    >
                        <Send className="h-3.5 w-3.5" />
                        Submit for Head Approval
                    </button>
                </form>
            </div>

            <div className="ss-card mb-6 overflow-hidden">
                <div className="ss-card-body">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
                        <CardHeader
                            icon={Boxes}
                            title="Current Stock Levels (Low Stock First)"
                            tone="emerald"
                            bordered={false}
                            className="!mb-0 !pb-0 !border-0"
                        />
                        <form
                            onSubmit={filterCatalog}
                            className="flex items-end gap-2 w-full sm:w-auto"
                        >
                            <div className="flex-1 sm:w-64">
                                <FieldLabel icon={Search} size="xs">
                                    Filter Catalog
                                </FieldLabel>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search SKU or name..."
                                    className="ss-input-sm w-full"
                                />
                            </div>
                            <button
                                type="submit"
                                className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0"
                            >
                                <Search className="h-3.5 w-3.5" />
                                Find
                            </button>
                        </form>
                    </div>
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[640px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>SKU</th>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th className="text-right">On-Hand / Min</th>
                                </tr>
                            </thead>
                            <tbody>
                                {productRows.map((p, idx) => (
                                    <tr key={p.id}>
                                        <td className="ss-td-num">{productRowOffset + idx + 1}</td>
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
                                        <td colSpan={5} className="ss-td-empty">
                                            No matching products found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ServerPagination
                    paginator={products}
                    pageName="products_page"
                    perPageParam="products_per_page"
                    itemLabel="products"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="ss-card overflow-hidden flex flex-col justify-between">
                    <div>
                        <CardHeader
                            icon={History}
                            title="My Recent Stock-In Encodings"
                            tone="emerald"
                            compact
                        />
                        <div className="ss-card-body">
                            <ul className="divide-y divide-slate-100 text-xs">
                                {movementRows.map((m) => (
                                    <li key={m.id} className="py-2 flex justify-between gap-2">
                                        <span>
                                            <strong>{m.product?.name}</strong> ({m.reference_number}
                                            )
                                        </span>
                                        <span className="font-mono font-bold text-emerald-700">
                                            +{m.quantity_change}
                                        </span>
                                    </li>
                                ))}
                                {movementRows.length === 0 && (
                                    <li className="py-3 text-slate-400">
                                        No deliveries encoded yet.
                                    </li>
                                )}
                            </ul>
                        </div>
                    </div>
                    <ServerPagination
                        paginator={myMovements}
                        pageName="movements_page"
                        perPageParam="movements_per_page"
                        itemLabel="deliveries"
                        compact
                    />
                </div>

                <div className="ss-card overflow-hidden flex flex-col justify-between">
                    <div>
                        <CardHeader
                            icon={AlertTriangle}
                            title="My Submitted Adjustment Requests"
                            tone="amber"
                            compact
                        />
                        <div className="ss-card-body">
                            <ul className="divide-y divide-slate-100 text-xs">
                                {adjustmentRows.map((a) => (
                                    <li key={a.id} className="py-2 flex justify-between gap-2">
                                        <span>
                                            <strong>{a.product?.name}</strong> ({a.quantity_delta})
                                            — {a.reason}
                                        </span>
                                        <span className="uppercase font-semibold text-slate-600">
                                            {a.status}
                                        </span>
                                    </li>
                                ))}
                                {adjustmentRows.length === 0 && (
                                    <li className="py-3 text-slate-400">
                                        No adjustment requests yet.
                                    </li>
                                )}
                            </ul>
                        </div>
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
