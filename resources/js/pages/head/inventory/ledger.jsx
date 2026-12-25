import { useEffect, useMemo, useRef, useState } from 'react';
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
import FieldError from '../../../components/ui/FieldError';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';
import { formatDateTime } from '../../../lib/format';

export default function StockLedgerIndex({
    movements,
    products = [],
    suppliers = [],
    movementTypes = [],
    filters = {},
}) {
    const { t } = usePreferences();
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
                badge: t('staff.stock.stock_badge', { count: p.stock_quantity }),
                keywords: p.sku,
            })),
        [products, t]
    );

    const productFilterOptions = useMemo(
        () => [{ value: '', label: t('head.led.all_products') }, ...productOptions],
        [productOptions, t]
    );

    const supplierOptions = useMemo(
        () => [
            { value: '', label: t('staff.stock.direct_supplier') },
            ...suppliers.map((s) => ({ value: s.id, label: s.name })),
        ],
        [suppliers, t]
    );

    const movementTypeOptions = useMemo(
        () => [
            { value: '', label: t('head.led.all_types') },
            ...movementTypes.map((m) => ({ value: m.value, label: m.label })),
        ],
        [movementTypes, t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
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
        return () => clearTimeout(timer);
    }, [productId, movementType, search]);

    const submitStockIn = async (e) => {
        e.preventDefault();
        const prod = products.find((p) => String(p.id) === String(stockInForm.data.product_id));
        const ok = await confirm({
            title: t('head.led.confirm_title'),
            message: t('head.led.confirm_msg'),
            confirmLabel: t('head.led.record_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('staff.stock.product_label'),
                    value: prod ? `${prod.sku} — ${prod.name}` : '-',
                },
                { label: t('staff.stock.quantity_label'), value: `+${stockInForm.data.quantity}` },
                {
                    label: t('head.led.dr_invoice'),
                    value: stockInForm.data.reference_number || t('staff.stock.ref_auto'),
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
    const hasFilters = Boolean(productId || movementType || search);

    return (
        <AppLayout title="Digital Stock Card & Stock-In Receiving">
            <form onSubmit={submitStockIn} className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={PackagePlus}
                    title={t('head.led.form_title')}
                    subtitle={t('head.led.form_sub')}
                    tone="emerald"
                />
                <div className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                        <div className="sm:col-span-2 lg:col-span-5">
                            <FieldLabel icon={Package} required>
                                {t('staff.stock.product_label')}
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable
                                value={stockInForm.data.product_id}
                                onChange={(val) => stockInForm.setData('product_id', val)}
                                options={productOptions}
                                placeholder={t('staff.stock.product_placeholder')}
                                searchPlaceholder={t('staff.stock.product_search')}
                            />
                            <FieldError message={stockInForm.errors.product_id} />
                        </div>
                        <div className="lg:col-span-3">
                            <FieldLabel icon={Truck}>{t('staff.stock.supplier_label')}</FieldLabel>
                            <PremiumSelect
                                searchable
                                clearable
                                value={stockInForm.data.supplier_id}
                                onChange={(val) => stockInForm.setData('supplier_id', val)}
                                options={supplierOptions}
                                placeholder={t('staff.stock.supplier_placeholder')}
                                searchPlaceholder={t('staff.stock.supplier_search')}
                            />
                            <FieldError message={stockInForm.errors.supplier_id} />
                        </div>
                        <div className="lg:col-span-2">
                            <FieldLabel icon={Hash} required>
                                {t('staff.stock.qty_plus')}
                            </FieldLabel>
                            <input
                                type="number"
                                min="1"
                                max="100000"
                                required
                                placeholder={t('staff.stock.qty_placeholder')}
                                value={stockInForm.data.quantity}
                                onChange={(e) => stockInForm.setData('quantity', e.target.value)}
                                className="ss-input font-mono"
                            />
                            <FieldError message={stockInForm.errors.quantity} />
                        </div>
                        <div className="lg:col-span-2">
                            <FieldLabel icon={Banknote}>{t('head.led.unit_cost')}</FieldLabel>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                max="99999999.99"
                                value={stockInForm.data.unit_cost}
                                onChange={(e) => stockInForm.setData('unit_cost', e.target.value)}
                                placeholder="0.00"
                                className="ss-input font-mono"
                            />
                            <FieldError message={stockInForm.errors.unit_cost} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
                        <div className="sm:col-span-3">
                            <FieldLabel
                                icon={FileText}
                                value={stockInForm.data.reference_number}
                                maxLength={100}
                            >
                                {t('head.led.dr_invoice')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={100}
                                value={stockInForm.data.reference_number}
                                onChange={(e) =>
                                    stockInForm.setData('reference_number', e.target.value)
                                }
                                placeholder={t('staff.stock.ref_placeholder')}
                                className="ss-input font-mono"
                            />
                            <FieldError message={stockInForm.errors.reference_number} />
                        </div>
                        <div className="sm:col-span-6">
                            <FieldLabel
                                icon={StickyNote}
                                value={stockInForm.data.remarks}
                                maxLength={500}
                            >
                                {t('head.led.delivery_remarks')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={500}
                                value={stockInForm.data.remarks}
                                onChange={(e) => stockInForm.setData('remarks', e.target.value)}
                                placeholder={t('staff.stock.remarks_placeholder')}
                                className="ss-input"
                            />
                            <FieldError message={stockInForm.errors.remarks} />
                        </div>
                        <div className="sm:col-span-3">
                            <button
                                type="submit"
                                disabled={stockInForm.processing || products.length === 0}
                                className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <PackagePlus className="h-3.5 w-3.5" />
                                {stockInForm.processing
                                    ? t('head.led.recording')
                                    : t('head.led.record_btn')}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            <div className="ss-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                    <FieldLabel icon={Package}>{t('head.led.filter_product')}</FieldLabel>
                    <PremiumSelect
                        searchable
                        clearable
                        value={productId}
                        onChange={setProductId}
                        options={productFilterOptions}
                        placeholder={t('head.led.all_products')}
                        searchPlaceholder={t('staff.stock.product_search')}
                    />
                </div>
                <div>
                    <FieldLabel icon={ArrowLeftRight}>{t('head.led.filter_type')}</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        clearable
                        value={movementType}
                        onChange={setMovementType}
                        options={movementTypeOptions}
                        placeholder={t('head.led.all_types')}
                    />
                </div>
                <div>
                    <FieldLabel icon={Search}>{t('head.led.filter_search')}</FieldLabel>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t('head.led.search_placeholder')}
                        className="ss-input"
                    />
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={ArrowLeftRight}
                    title={t('head.led.table_title')}
                    subtitle={t('head.led.table_sub')}
                    tone="violet"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[960px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('staff.shifts.col_date')}</th>
                                    <th>{t('head.prod.col_product')}</th>
                                    <th>{t('head.led.col_type_ref')}</th>
                                    <th className="text-right">{t('head.led.col_change')}</th>
                                    <th className="text-right">{t('head.led.col_balance')}</th>
                                    <th>{t('head.led.col_actor')}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((m, idx) => (
                                    <tr key={m.id} className="align-top">
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                        <td className="py-2.5 pr-3 ss-td-wide whitespace-nowrap break-normal text-slate-500">
                                            {formatDateTime(m.created_at, { seconds: true })}
                                        </td>
                                        <td className="py-2.5 px-3 ss-td-wide whitespace-nowrap break-normal">
                                            <div className="font-semibold text-slate-900 whitespace-nowrap">
                                                {m.product?.name}
                                            </div>
                                            <div className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
                                                {m.product?.sku}
                                            </div>
                                        </td>
                                        <td className="py-2.5 px-3 ss-td-wide whitespace-nowrap break-normal">
                                            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold uppercase whitespace-nowrap">
                                                {String(m.movement_type).replaceAll('_', ' ')}
                                            </span>
                                            <div className="font-mono text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                                                {m.reference_number || '-'}
                                            </div>
                                        </td>
                                        <td className="py-2.5 px-3 text-right font-mono font-bold ss-td-wide whitespace-nowrap break-normal">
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
                                        <td className="py-2.5 px-3 text-right font-mono text-slate-600 ss-td-wide whitespace-nowrap break-normal">
                                            {m.balance_before} → <strong>{m.balance_after}</strong>
                                        </td>
                                        <td className="py-2.5 pl-3 text-slate-600">
                                            <div className="font-medium text-slate-800">
                                                {m.performer?.name || t('head.led.system_actor')}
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
                                                    hasFilters
                                                        ? t('head.led.empty_match_title')
                                                        : t('head.led.empty_title')
                                                }
                                                description={
                                                    hasFilters
                                                        ? t('head.led.empty_match_desc')
                                                        : t('head.led.empty_desc')
                                                }
                                                action={
                                                    hasFilters
                                                        ? {
                                                              label: t('head.prod.reset_filters'),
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
                <ServerPagination paginator={movements} itemLabel={t('head.led.item_label')} />
            </div>
        </AppLayout>
    );
}
