import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { AlertTriangle, Boxes, PackageSearch, RotateCcw, Search } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import StaffStockForms from '../../../components/inventory/StaffStockForms';
import StaffStockHistoryCards from '../../../components/inventory/StaffStockHistoryCards';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function StaffStockInIndex({
    productOptions = [],
    products,
    suppliers = [],
    adjustmentTypes = [],
    myMovements,
    myAdjustments,
    search: initialSearch = '',
    lowStockOnly: initialLowStockOnly = false,
}) {
    const { t } = usePreferences();
    const [search, setSearch] = useState(initialSearch);
    const [lowStockOnly, setLowStockOnly] = useState(Boolean(initialLowStockOnly));
    const firstRender = useRef(true);

    const productRows = Array.isArray(products) ? products : products?.data || [];
    const productRowOffset = getRowOffset(products);
    const selectProducts = productOptions.length > 0 ? productOptions : productRows;
    const movementRows = Array.isArray(myMovements) ? myMovements : myMovements?.data || [];
    const adjustmentRows = Array.isArray(myAdjustments) ? myAdjustments : myAdjustments?.data || [];
    const hasFilter = Boolean(search.trim() || lowStockOnly);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            const params = {};
            if (search.trim()) params.search = search.trim();
            if (lowStockOnly) params.low_stock_only = 1;
            router.get('/staff/stock-in', params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [search, lowStockOnly]);

    return (
        <AppLayout title="Stock-In Receiving & Low-Stock Monitor">
            <StaffStockForms
                selectProducts={selectProducts}
                suppliers={suppliers}
                adjustmentTypes={adjustmentTypes}
            />

            <div className="ss-card mb-6 overflow-hidden">
                <CardHeader
                    icon={Boxes}
                    title={t('staff.stock.levels_title')}
                    subtitle={t('staff.stock.levels_sub')}
                    tone="blue"
                    action={
                        <div className="flex flex-wrap items-end gap-2 w-full sm:w-auto">
                            <div className="flex-1 sm:w-56">
                                <FieldLabel icon={Search} size="xs">
                                    {t('staff.stock.filter_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t('staff.stock.filter_placeholder')}
                                    className="ss-input-sm w-full"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={() => setLowStockOnly((prev) => !prev)}
                                className={`ss-btn-sm border shrink-0 transition ${
                                    lowStockOnly
                                        ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-700'
                                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <AlertTriangle className="h-3.5 w-3.5" />
                                {t('staff.stock.low_stock_only')}
                            </button>
                            {hasFilter && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch('');
                                        setLowStockOnly(false);
                                    }}
                                    className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    {t('staff.stock.clear_filter')}
                                </button>
                            )}
                        </div>
                    }
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[640px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('staff.stock.col_sku')}</th>
                                    <th>{t('staff.stock.col_product')}</th>
                                    <th>{t('staff.stock.col_category')}</th>
                                    <th className="text-right">{t('staff.stock.col_onhand')}</th>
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
                                            <EmptyState
                                                icon={PackageSearch}
                                                tone="amber"
                                                title={
                                                    hasFilter
                                                        ? t('staff.stock.empty_match_title')
                                                        : t('staff.stock.empty_catalog_title')
                                                }
                                                description={
                                                    hasFilter
                                                        ? t('staff.stock.empty_match_desc')
                                                        : t('staff.stock.empty_catalog_desc')
                                                }
                                                action={
                                                    hasFilter
                                                        ? {
                                                              label: t('staff.stock.clear_filter'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  setLowStockOnly(false);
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
                <ServerPagination
                    paginator={products}
                    pageName="products_page"
                    perPageParam="products_per_page"
                    itemLabel={t('pos.item_products')}
                />
            </div>

            <StaffStockHistoryCards
                myMovements={myMovements}
                myAdjustments={myAdjustments}
                movementRows={movementRows}
                adjustmentRows={adjustmentRows}
            />
        </AppLayout>
    );
}
