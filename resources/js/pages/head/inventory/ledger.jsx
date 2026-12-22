import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router, useForm } from '@inertiajs/react';
import {
    ArrowLeftRight,
    Banknote,
    FileText,
    Hash,
    Package,
    PackagePlus,
    RotateCcw,
    Search,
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
    const confirm = useConfirm();

    const stockInForm = useForm({
        product_id: '',
        supplier_id: '',
        quantity: '1',
        unit_cost: '',
        reference_number: '',
        remarks: '',
    });

    const productOptions = useMemo(
        () =>
            products.map((p) => ({
                value: p.id,
                label: p.name,
                sublabel: `SKU: ${p.sku}`,
                badge: `Stock: ${p.stock_quantity}`,
                keywords: p.sku,
            })),
        [products]
    );

    const productFilterOptions = useMemo(
        () => [{ value: '', label: 'All Products' }, ...productOptions],
        [productOptions]
    );

    const supplierOptions = useMemo(
        () => [
            { value: '', label: 'Direct / No Supplier' },
            ...suppliers.map((s) => ({ value: s.id, label: s.name })),
        ],
        [suppliers]
    );

    const movementTypeOptions = useMemo(
        () => [
            { value: '', label: 'All Movement Types' },
            ...movementTypes.map((m) => ({ value: m.value, label: m.label })),
        ],
        [movementTypes]
    );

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

    const submitStockIn = async (e) => {
        e.preventDefault();
        const prod = products.find((p) => String(p.id) === String(stockInForm.data.product_id));
        const ok = await confirm({
            title: 'Record Stock-In Delivery?',
            message:
                'This will immediately increase product inventory and append a permanent Stock Card ledger entry.',
            confirmLabel: 'Record Stock-In',
            tone: 'emerald',
            details: [
                { label: 'Product', value: prod ? `${prod.sku} — ${prod.name}` : '-' },
                { label: 'Quantity', value: `+${stockInForm.data.quantity}` },
                {
                    label: 'DR / Invoice #',
                    value: stockInForm.data.reference_number || 'Auto-generated',
                },
            ],
        });
        if (!ok) return;
        stockInForm.post('/head/inventory/stock-in', {
            preserveScroll: true,
            onSuccess: () =>
                stockInForm.reset('quantity', 'unit_cost', 'reference_number', 'remarks'),
        });
    };

    const rows = movements?.data || [];
    const rowOffset = getRowOffset(movements);

    return (
        <AppLayout title="Digital Stock Card & Stock-In Receiving">
            <form onSubmit={submitStockIn} className="ss-card p-5 mb-6 space-y-4">
                <CardHeader
                    icon={PackagePlus}
                    title="Record Stock-In Delivery"
                    tone="emerald"
                    bordered={false}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                    <div className="sm:col-span-2 lg:col-span-5">
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={stockInForm.data.product_id}
                            onChange={(val) => stockInForm.setData('product_id', val)}
                            options={productOptions}
                            placeholder="Select product..."
                            searchPlaceholder="Search product name or SKU..."
                        />
                    </div>
                    <div className="lg:col-span-3">
                        <FieldLabel icon={Truck}>Supplier</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={stockInForm.data.supplier_id}
                            onChange={(val) => stockInForm.setData('supplier_id', val)}
                            options={supplierOptions}
                            placeholder="Select supplier..."
                            searchPlaceholder="Search supplier..."
                        />
                    </div>
                    <div className="lg:col-span-2">
                        <FieldLabel icon={Hash} required>
                            Quantity (+)
                        </FieldLabel>
                        <input
                            type="number"
                            min="1"
                            required
                            placeholder="e.g., 50"
                            value={stockInForm.data.quantity}
                            onChange={(e) => stockInForm.setData('quantity', e.target.value)}
                            className="ss-input font-mono"
                        />
                    </div>
                    <div className="lg:col-span-2">
                        <FieldLabel icon={Banknote}>Unit Cost (₱)</FieldLabel>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={stockInForm.data.unit_cost}
                            onChange={(e) => stockInForm.setData('unit_cost', e.target.value)}
                            placeholder="0.00"
                            className="ss-input font-mono"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                    <div className="sm:col-span-3">
                        <FieldLabel
                            icon={FileText}
                            value={stockInForm.data.reference_number}
                            maxLength={100}
                        >
                            DR / Invoice #
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={100}
                            value={stockInForm.data.reference_number}
                            onChange={(e) =>
                                stockInForm.setData('reference_number', e.target.value)
                            }
                            placeholder="Auto if blank"
                            className="ss-input font-mono"
                        />
                    </div>
                    <div className="sm:col-span-6">
                        <FieldLabel
                            icon={StickyNote}
                            value={stockInForm.data.remarks}
                            maxLength={500}
                        >
                            Delivery Remarks
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={500}
                            value={stockInForm.data.remarks}
                            onChange={(e) => stockInForm.setData('remarks', e.target.value)}
                            placeholder="Delivery remarks..."
                            className="ss-input"
                        />
                    </div>
                    <div className="sm:col-span-3">
                        <button
                            type="submit"
                            disabled={stockInForm.processing || products.length === 0}
                            className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <PackagePlus className="h-3.5 w-3.5" />
                            {stockInForm.processing ? 'Recording...' : 'Record Stock-In'}
                        </button>
                    </div>
                </div>
            </form>

            <div className="ss-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                    <FieldLabel icon={Package}>Product Filter</FieldLabel>
                    <PremiumSelect
                        searchable
                        clearable
                        value={productId}
                        onChange={setProductId}
                        options={productFilterOptions}
                        placeholder="All Products"
                        searchPlaceholder="Search product or SKU..."
                    />
                </div>
                <div>
                    <FieldLabel icon={ArrowLeftRight}>Movement Type Filter</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        clearable
                        value={movementType}
                        onChange={setMovementType}
                        options={movementTypeOptions}
                        placeholder="All Movement Types"
                    />
                </div>
                <div>
                    <FieldLabel icon={Search}>Search Ledger</FieldLabel>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search Ref # or remarks..."
                        className="ss-input"
                    />
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[820px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Date</th>
                                    <th>Product</th>
                                    <th>Type / Ref</th>
                                    <th className="text-right">Change</th>
                                    <th className="text-right">Balance</th>
                                    <th>Actor / Remarks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((m, idx) => (
                                    <tr key={m.id} className="align-top">
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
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
                                                <div
                                                    title={m.remarks}
                                                    className="text-[11px] text-slate-500 ss-cell-clamp"
                                                >
                                                    {m.remarks}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="ss-td-empty">
                                            <EmptyState
                                                icon={ArrowLeftRight}
                                                tone="violet"
                                                title={
                                                    productId || movementType || search
                                                        ? 'No matching stock movements'
                                                        : 'No stock ledger entries yet'
                                                }
                                                description={
                                                    productId || movementType || search
                                                        ? 'No movements matched your current product, type, or reference filters.'
                                                        : 'Record a stock-in delivery above or complete sales and releases to populate the digital stock card.'
                                                }
                                                action={
                                                    productId || movementType || search
                                                        ? {
                                                              label: 'Reset Filters',
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setProductId('');
                                                                  setMovementType('');
                                                                  setSearch('');
                                                              },
                                                          }
                                                        : null
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ServerPagination paginator={movements} itemLabel="movements" />
            </div>
        </AppLayout>
    );
}
