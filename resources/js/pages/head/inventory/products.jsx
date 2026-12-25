import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Archive,
    Boxes,
    FolderTree,
    Layers,
    Package,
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
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader, KpiCard } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { formatCompactNumber, formatCurrency, formatNumber } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function ProductsIndex({
    products,
    categories = [],
    productTypes = [],
    filters = {},
    stats = {},
}) {
    const { t } = usePreferences();
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [productType, setProductType] = useState(filters.product_type || '');
    const [stockState, setStockState] = useState(filters.stock_state || '');
    const [editingProduct, setEditingProduct] = useState(null);
    const firstRender = useRef(true);
    const confirm = useConfirm();

    const stockLevelOptions = useMemo(
        () => [
            { value: '', label: t('head.prod.all_stock') },
            { value: 'low', label: t('head.prod.low_stock') },
            { value: 'out', label: t('head.prod.out_stock') },
        ],
        [t]
    );

    const categoryFilterOptions = useMemo(
        () => [
            { value: '', label: t('head.prod.all_categories') },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
        ],
        [categories, t]
    );

    const typeFilterOptions = useMemo(
        () => [
            { value: '', label: t('head.prod.all_types') },
            ...productTypes.map((pt) => ({ value: pt.value, label: pt.label })),
        ],
        [productTypes, t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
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
        return () => clearTimeout(timer);
    }, [search, categoryId, productType, stockState]);

    const archive = async (p) => {
        const ok = await confirm({
            title: t('head.prod.archive_confirm_title'),
            message: t('head.prod.archive_confirm_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [
                { label: t('head.prod.sku_label'), value: p.sku },
                { label: t('head.prod.col_product'), value: p.name },
                {
                    label: t('head.prod.current_stock'),
                    value: `${p.stock_quantity} ${p.unit_of_measure}`,
                },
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
            title: t('head.prod.bulk_confirm_title'),
            message: t('head.prod.bulk_confirm_msg'),
            confirmLabel: t('head.prod.bulk_confirm_btn', { count: selection.selectedCount }),
            tone: 'rose',
            details: [
                {
                    label: t('head.prod.selected_items'),
                    value: `${selection.selectedCount} ${t('head.prod.item_selected', { count: selection.selectedCount })}`,
                },
            ],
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

    const hasActiveFilters = Boolean(search || categoryId || productType || stockState);

    return (
        <AppLayout title="Master Product Catalog">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <KpiCard
                    icon={Boxes}
                    tone="emerald"
                    label={t('head.prod.kpi_total')}
                    value={formatCompactNumber(stats.total)}
                    fullValue={formatNumber(stats.total)}
                    subtitle={t('head.prod.kpi_total_sub')}
                />
                <KpiCard
                    icon={AlertTriangle}
                    tone="amber"
                    label={t('head.prod.kpi_low')}
                    value={formatCompactNumber(stats.low_stock)}
                    fullValue={formatNumber(stats.low_stock)}
                    subtitle={t('head.prod.kpi_low_sub')}
                />
                <KpiCard
                    icon={PackageX}
                    tone="rose"
                    label={t('head.prod.kpi_out')}
                    value={formatCompactNumber(stats.out_of_stock)}
                    fullValue={formatNumber(stats.out_of_stock)}
                    subtitle={t('head.prod.kpi_out_sub')}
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
                    <FieldLabel icon={Search}>{t('head.prod.search_label')}</FieldLabel>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('head.prod.search_placeholder')}
                        className="ss-input"
                    />
                </div>
                <div>
                    <FieldLabel icon={FolderTree}>{t('head.prod.cat_filter')}</FieldLabel>
                    <PremiumSelect
                        searchable
                        clearable
                        value={categoryId}
                        onChange={setCategoryId}
                        options={categoryFilterOptions}
                        placeholder={t('head.prod.all_categories')}
                        searchPlaceholder={t('head.prod.cat_search')}
                    />
                </div>
                <div>
                    <FieldLabel icon={Layers}>{t('head.prod.type_filter')}</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        clearable
                        value={productType}
                        onChange={setProductType}
                        options={typeFilterOptions}
                        placeholder={t('head.prod.all_types')}
                    />
                </div>
                <div>
                    <FieldLabel icon={AlertTriangle}>{t('head.prod.stock_filter')}</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        clearable
                        value={stockState}
                        onChange={setStockState}
                        options={stockLevelOptions}
                        placeholder={t('head.prod.all_stock')}
                    />
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Package}
                    title={t('head.prod.table_title')}
                    subtitle={t('head.prod.table_sub')}
                    tone="emerald"
                />
                <div className="ss-card-body">
                    <TableSelectionBar
                        count={selection.selectedCount}
                        itemLabel={t('head.prod.item_selected', { count: selection.selectedCount })}
                        onClear={selection.clear}
                    >
                        <button
                            type="button"
                            onClick={bulkArchive}
                            className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                            <Archive className="h-3.5 w-3.5" />
                            {t('head.prod.archive_selected')}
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
                                            ariaLabel={t('head.prod.select_all_aria')}
                                        />
                                    </th>
                                    <th>{t('head.prod.col_product')}</th>
                                    <th>{t('head.prod.col_sku_barcode')}</th>
                                    <th>{t('head.prod.col_type')}</th>
                                    <th className="text-right">{t('head.prod.col_cost_sell')}</th>
                                    <th className="text-right">{t('head.prod.col_stock')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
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
                                                    ariaLabel={t('head.prod.select_one_aria', {
                                                        name: p.name,
                                                    })}
                                                />
                                            </td>
                                            <td className="py-3 pr-3">
                                                <div className="flex items-center gap-2.5">
                                                    {p.image_path ? (
                                                        <img
                                                            src={`/storage/${p.image_path}`}
                                                            alt={p.name}
                                                            loading="lazy"
                                                            decoding="async"
                                                            className="h-9 w-9 rounded-lg object-cover border border-slate-200 shrink-0"
                                                        />
                                                    ) : (
                                                        <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-[11px] shrink-0">
                                                            {p.name.slice(0, 2).toUpperCase()}
                                                        </span>
                                                    )}
                                                    <div className="min-w-0">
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
                                                            label: t('head.prod.edit_btn'),
                                                            icon: Pencil,
                                                            tone: 'default',
                                                            onClick: () => setEditingProduct(p),
                                                        },
                                                        {
                                                            key: 'archive',
                                                            label: t('head.prod.archive_btn'),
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
                                                    hasActiveFilters
                                                        ? t('head.prod.empty_match_title')
                                                        : t('head.prod.empty_title')
                                                }
                                                description={
                                                    hasActiveFilters
                                                        ? t('head.prod.empty_match_desc')
                                                        : t('head.prod.empty_desc')
                                                }
                                                action={
                                                    hasActiveFilters
                                                        ? {
                                                              label: t('head.prod.reset_filters'),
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
                <ServerPagination paginator={products} itemLabel={t('pos.item_products')} />
            </div>
        </AppLayout>
    );
}
