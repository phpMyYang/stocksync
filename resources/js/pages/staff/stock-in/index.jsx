import { useMemo, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Boxes,
    FileText,
    Hash,
    MessageSquareWarning,
    Package,
    PackagePlus,
    PackageSearch,
    RotateCcw,
    Search,
    Send,
    StickyNote,
    Truck,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import StaffStockHistoryCards from '../../../components/inventory/StaffStockHistoryCards';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function StaffStockInIndex({
    productOptions = [],
    products,
    suppliers = [],
    adjustmentTypes = [],
    myMovements,
    myAdjustments,
    search: initialSearch = '',
}) {
    const { t } = usePreferences();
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
                badge: t('staff.stock.stock_badge', { count: p.stock_quantity }),
                keywords: p.sku,
            })),
        [selectProducts, t]
    );

    const supplierSelectOptions = useMemo(
        () => [
            { value: '', label: t('staff.stock.direct_supplier') },
            ...suppliers.map((s) => ({ value: s.id, label: s.name })),
        ],
        [suppliers, t]
    );

    const adjustmentTypeOptions = useMemo(
        () => adjustmentTypes.map((item) => ({ value: item.value, label: item.label })),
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
            title: t('staff.stock.receive_confirm_title'),
            message: t('staff.stock.receive_confirm_msg'),
            confirmLabel: t('staff.stock.encode_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('staff.stock.product_label'),
                    value: prod ? `${prod.sku} — ${prod.name}` : '-',
                },
                { label: t('staff.stock.quantity_label'), value: `+${receiveForm.data.quantity}` },
                {
                    label: t('staff.req.col_ref'),
                    value: receiveForm.data.reference_number || t('staff.stock.ref_auto'),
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
            title: t('staff.stock.adj_confirm_title'),
            message: t('staff.stock.adj_confirm_msg'),
            confirmLabel: t('staff.stock.adj_confirm_btn'),
            tone: 'amber',
            details: [
                {
                    label: t('staff.stock.product_label'),
                    value: prod ? `${prod.sku} — ${prod.name}` : '-',
                },
                { label: t('staff.stock.issue_type'), value: adjForm.data.adjustment_type },
                { label: t('staff.stock.quantity_label'), value: `-${adjForm.data.quantity}` },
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
                <form onSubmit={submitReceive} className="ss-card overflow-hidden">
                    <CardHeader
                        icon={PackagePlus}
                        title={t('staff.stock.receive_title')}
                        subtitle={t('staff.stock.receive_sub')}
                        tone="emerald"
                    />
                    <div className="ss-card-body space-y-4">
                        <div>
                            <FieldLabel icon={Package} required>
                                {t('staff.stock.product_label')}
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable
                                value={receiveForm.data.product_id}
                                onChange={(val) => receiveForm.setData('product_id', val)}
                                options={productSelectOptions}
                                placeholder={t('staff.stock.product_placeholder')}
                                searchPlaceholder={t('staff.stock.product_search')}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <FieldLabel icon={Truck}>
                                    {t('staff.stock.supplier_label')}
                                </FieldLabel>
                                <PremiumSelect
                                    searchable
                                    clearable
                                    value={receiveForm.data.supplier_id}
                                    onChange={(val) => receiveForm.setData('supplier_id', val)}
                                    options={supplierSelectOptions}
                                    placeholder={t('staff.stock.supplier_placeholder')}
                                    searchPlaceholder={t('staff.stock.supplier_search')}
                                />
                            </div>
                            <div>
                                <FieldLabel icon={Hash} required>
                                    {t('staff.stock.qty_plus')}
                                </FieldLabel>
                                <input
                                    type="number"
                                    min="1"
                                    required
                                    placeholder={t('staff.stock.qty_placeholder')}
                                    value={receiveForm.data.quantity}
                                    onChange={(e) =>
                                        receiveForm.setData('quantity', e.target.value)
                                    }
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
                                    {t('staff.stock.ref_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={100}
                                    value={receiveForm.data.reference_number}
                                    onChange={(e) =>
                                        receiveForm.setData('reference_number', e.target.value)
                                    }
                                    placeholder={t('staff.stock.ref_placeholder')}
                                    className="ss-input font-mono"
                                />
                            </div>
                            <div>
                                <FieldLabel
                                    icon={StickyNote}
                                    value={receiveForm.data.remarks}
                                    maxLength={500}
                                >
                                    {t('staff.stock.remarks_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={500}
                                    placeholder={t('staff.stock.remarks_placeholder')}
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
                            {receiveForm.processing
                                ? t('staff.stock.saving')
                                : t('staff.stock.encode_btn')}
                        </button>
                    </div>
                </form>

                <form onSubmit={submitAdjustment} className="ss-card overflow-hidden">
                    <CardHeader
                        icon={AlertTriangle}
                        title={t('staff.stock.adj_title')}
                        subtitle={t('staff.stock.adj_sub')}
                        tone="amber"
                    />
                    <div className="ss-card-body space-y-4">
                        <div>
                            <FieldLabel icon={Package} required>
                                {t('staff.stock.product_label')}
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable
                                value={adjForm.data.product_id}
                                onChange={(val) => adjForm.setData('product_id', val)}
                                options={productSelectOptions}
                                placeholder={t('staff.stock.product_placeholder')}
                                searchPlaceholder={t('staff.stock.product_search')}
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <FieldLabel icon={AlertTriangle} required>
                                    {t('staff.stock.issue_type')}
                                </FieldLabel>
                                <PremiumSelect
                                    required
                                    searchable={false}
                                    value={adjForm.data.adjustment_type}
                                    onChange={(val) => adjForm.setData('adjustment_type', val)}
                                    options={adjustmentTypeOptions}
                                    placeholder={t('staff.stock.issue_placeholder')}
                                />
                            </div>
                            <div>
                                <FieldLabel icon={Hash} required>
                                    {t('staff.stock.quantity_label')}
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
                                {t('staff.stock.reason_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                minLength={5}
                                maxLength={500}
                                value={adjForm.data.reason}
                                onChange={(e) => adjForm.setData('reason', e.target.value)}
                                placeholder={t('staff.stock.reason_placeholder')}
                                className="ss-input"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={adjForm.processing || selectProducts.length === 0}
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <Send className="h-3.5 w-3.5" />
                            {t('staff.stock.adj_submit_btn')}
                        </button>
                    </div>
                </form>
            </div>

            <div className="ss-card mb-6 overflow-hidden">
                <CardHeader
                    icon={Boxes}
                    title={t('staff.stock.levels_title')}
                    subtitle={t('staff.stock.levels_sub')}
                    tone="blue"
                    action={
                        <form
                            onSubmit={filterCatalog}
                            className="flex items-end gap-2 w-full sm:w-auto"
                        >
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
                                type="submit"
                                className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0"
                            >
                                <Search className="h-3.5 w-3.5" />
                                {t('staff.stock.find_btn')}
                            </button>
                        </form>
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
                                                    search || initialSearch
                                                        ? t('staff.stock.empty_match_title')
                                                        : t('staff.stock.empty_catalog_title')
                                                }
                                                description={
                                                    search || initialSearch
                                                        ? t('staff.stock.empty_match_desc')
                                                        : t('staff.stock.empty_catalog_desc')
                                                }
                                                action={
                                                    search || initialSearch
                                                        ? {
                                                              label: t('staff.stock.clear_filter'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  router.get(
                                                                      '/staff/stock-in',
                                                                      {},
                                                                      {
                                                                          preserveState: true,
                                                                          replace: true,
                                                                      }
                                                                  );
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
