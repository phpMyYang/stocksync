import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Archive,
    Boxes,
    FolderTree,
    Layers,
    PackageSearch,
    PackageX,
    Pencil,
    RotateCcw,
    Search,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import ProductForm from '../../../components/inventory/ProductForm';
import { ServerPagination } from '../../../components/ui/Pagination';
import {
    TableCheckbox,
    TableSelectionBar,
    useTableSelection,
} from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { KpiCard } from '../../../components/ui/Card';
import { formatCompactNumber, formatCurrency, formatNumber } from '../../../lib/format';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

const STOCK_LEVEL_OPTIONS = [
    { value: '', label: 'All Stock Levels' },
    { value: 'low', label: 'Low Stock' },
    { value: 'out', label: 'Out of Stock' },
];

export default function ProductsIndex({
    products,
    categories = [],
    productTypes = [],
    filters = {},
    stats = {},
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [productType, setProductType] = useState(filters.product_type || '');
    const [stockState, setStockState] = useState(filters.stock_state || '');
    const [editingProduct, setEditingProduct] = useState(null);
    const firstRender = useRef(true);
    const confirm = useConfirm();

    const categoryFilterOptions = useMemo(
        () => [
            { value: '', label: 'All Categories' },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
        ],
        [categories]
    );

    const typeFilterOptions = useMemo(
        () => [
            { value: '', label: 'All Classifications' },
            ...productTypes.map((t) => ({ value: t.value, label: t.label })),
        ],
        [productTypes]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const t = setTimeout(() => {
            router.get(
                '/head/inventory/products',
                {
                    search: search || undefined,
                    category_id: categoryId || undefined,
                    product_type: productType || undefined,
                    stock_state: stockState || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 350);
        return () => clearTimeout(t);
    }, [search, categoryId, productType, stockState]);

    const archive = async (p) => {
        const ok = await confirm({
            title: 'Archive Product to Recycle Bin?',
            message:
                'The product will be removed from active catalog lists and can be restored from the Recycle Bin.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [
                { label: 'SKU', value: p.sku },
                { label: 'Product', value: p.name },
                { label: 'Current Stock', value: `${p.stock_quantity} ${p.unit_of_measure}` },
            ],
        });
        if (!ok) return;
        router.delete(`/head/inventory/products/${p.id}`, { preserveScroll: true });
    };

    const rows = products?.data || [];
    const selection = useTableSelection(rows.map((p) => p.id));

    const bulkArchive = async () => {
        if (selection.selectedCount === 0) return;
        const ok = await confirm({
            title: 'Archive Selected Products?',
            message:
                'Selected products will be moved to the Recycle Bin and can be restored anytime.',
            confirmLabel: `Archive ${selection.selectedCount} Product(s)`,
            tone: 'rose',
            details: [{ label: 'Selected Items', value: `${selection.selectedCount} product(s)` }],
        });
        if (!ok) return;
        router.post(
            '/head/inventory/products/bulk-archive',
            { ids: selection.selected },
            {
                preserveScroll: true,
                onSuccess: () => selection.clear(),
            }
        );
    };

    return (
        <AppLayout title="Master Product Catalog">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <KpiCard
                    icon={Boxes}
                    tone="emerald"
                    label="Total Catalog Items"
                    value={formatCompactNumber(stats.total)}
                    fullValue={formatNumber(stats.total)}
                    subtitle="Registered master products"
                />
                <KpiCard
                    icon={AlertTriangle}
                    tone="amber"
                    label="Low Stock Alerts"
                    value={formatCompactNumber(stats.low_stock)}
                    fullValue={formatNumber(stats.low_stock)}
                    subtitle="At or below minimum level"
                />
                <KpiCard
                    icon={PackageX}
                    tone="rose"
                    label="Out of Stock"
                    value={formatCompactNumber(stats.out_of_stock)}
                    fullValue={formatNumber(stats.out_of_stock)}
                    subtitle="Needs immediate restock"
                />
            </div>

            <ProductForm
                key={editingProduct?.id || 'create'}
                product={editingProduct}
                categories={categories}
                productTypes={productTypes}
                onDone={() => setEditingProduct(null)}
                onCancel={editingProduct ? () => setEditingProduct(null) : undefined}
            />

            <div className="ss-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                    <FieldLabel icon={Search}>Search Catalog</FieldLabel>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, SKU, or barcode..."
                        className="ss-input"
                    />
                </div>
                <div>
                    <FieldLabel icon={FolderTree}>Category Filter</FieldLabel>
                    <PremiumSelect
                        searchable
                        clearable
                        value={categoryId}
                        onChange={setCategoryId}
                        options={categoryFilterOptions}
                        placeholder="All Categories"
                        searchPlaceholder="Search category..."
                    />
                </div>
                <div>
                    <FieldLabel icon={Layers}>Classification Filter</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        clearable
                        value={productType}
                        onChange={setProductType}
                        options={typeFilterOptions}
                        placeholder="All Classifications"
                    />
                </div>
                <div>
                    <FieldLabel icon={AlertTriangle}>Stock Level Filter</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        clearable
                        value={stockState}
                        onChange={setStockState}
                        options={STOCK_LEVEL_OPTIONS}
                        placeholder="All Stock Levels"
                    />
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    <TableSelectionBar
                        count={selection.selectedCount}
                        itemLabel="product(s)"
                        onClear={selection.clear}
                    >
                        <button
                            type="button"
                            onClick={bulkArchive}
                            className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                            <Archive className="h-3.5 w-3.5" />
                            Archive Selected
                        </button>
                    </TableSelectionBar>

                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[820px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-check">
                                        <TableCheckbox
                                            checked={selection.allSelected}
                                            indeterminate={selection.someSelected}
                                            disabled={rows.length === 0}
                                            onChange={selection.toggleAll}
                                            ariaLabel="Select all products on this page"
                                        />
                                    </th>
                                    <th>Product</th>
                                    <th>SKU / Barcode</th>
                                    <th>Type</th>
                                    <th className="text-right">Cost / Sell</th>
                                    <th className="text-right">Stock</th>
                                    <th className="ss-sticky-action-th">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((p) => {
                                    const isLow = p.stock_quantity <= p.min_stock_level;
                                    const checked = selection.isSelected(p.id);
                                    return (
                                        <tr key={p.id} className={checked ? 'ss-row-selected' : ''}>
                                            <td className="ss-td-check">
                                                <TableCheckbox
                                                    checked={checked}
                                                    onChange={() => selection.toggle(p.id)}
                                                    ariaLabel={`Select ${p.name}`}
                                                />
                                            </td>
                                            <td className="py-3 pr-3">
                                                <div className="flex items-center gap-2.5">
                                                    {p.image_path ? (
                                                        <img
                                                            src={`/storage/${p.image_path}`}
                                                            alt={p.name}
                                                            className="h-9 w-9 rounded-lg object-cover border border-slate-200"
                                                        />
                                                    ) : (
                                                        <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-[11px]">
                                                            {p.name.slice(0, 2).toUpperCase()}
                                                        </span>
                                                    )}
                                                    <div>
                                                        <div className="font-semibold text-slate-900">
                                                            {p.name}
                                                        </div>
                                                        <div className="text-[11px] text-slate-500">
                                                            {p.category?.name} · {p.unit_of_measure}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 font-mono">
                                                <div>{p.sku}</div>
                                                <div className="text-[11px] text-slate-400">
                                                    {p.barcode}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3">
                                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium capitalize">
                                                    {String(p.product_type).replaceAll('_', ' ')}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-right ss-money">
                                                {formatCurrency(p.cost_price)} /{' '}
                                                {formatCurrency(p.selling_price)}
                                            </td>
                                            <td className="py-3 px-3 text-right font-mono">
                                                <span
                                                    className={`px-2 py-0.5 rounded-full font-bold ${
                                                        p.stock_quantity <= 0
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : isLow
                                                              ? 'bg-amber-100 text-amber-800'
                                                              : 'bg-emerald-100 text-emerald-800'
                                                    }`}
                                                >
                                                    {p.stock_quantity} / {p.min_stock_level}
                                                </span>
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'edit',
                                                            label: 'Edit Product',
                                                            icon: Pencil,
                                                            tone: 'default',
                                                            onClick: () => setEditingProduct(p),
                                                        },
                                                        {
                                                            key: 'archive',
                                                            label: 'Archive to Recycle Bin',
                                                            icon: Archive,
                                                            tone: 'rose',
                                                            onClick: () => archive(p),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="ss-td-empty">
                                            <EmptyState
                                                icon={PackageSearch}
                                                tone="emerald"
                                                title={
                                                    search ||
                                                    categoryId ||
                                                    productType ||
                                                    stockState
                                                        ? 'No matching products found'
                                                        : 'Your master catalog is empty'
                                                }
                                                description={
                                                    search ||
                                                    categoryId ||
                                                    productType ||
                                                    stockState
                                                        ? 'Try clearing or adjusting your search query, category, product type, or stock alert filter.'
                                                        : 'Add your first school supply, office item, or free kit product using the form above.'
                                                }
                                                action={
                                                    search ||
                                                    categoryId ||
                                                    productType ||
                                                    stockState
                                                        ? {
                                                              label: 'Reset Filters',
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  setCategoryId('');
                                                                  setProductType('');
                                                                  setStockState('');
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
                <ServerPagination paginator={products} itemLabel="products" />
            </div>
        </AppLayout>
    );
}
