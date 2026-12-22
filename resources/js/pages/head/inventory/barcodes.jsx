import { useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { Barcode, Filter, PackageSearch, Printer, RotateCcw, Search, Trash2 } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import BarcodeSvg from '../../../components/BarcodeSvg';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { formatCurrency } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

function BarcodeLabelCard({ item }) {
    return (
        <div className="rounded-xl bg-white border border-slate-300 p-3 text-center break-inside-avoid">
            <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
            <p className="text-[11px] text-slate-500 mb-1.5 font-mono">
                {item.sku} ·{' '}
                {item.product_type === 'school_supply_sale'
                    ? formatCurrency(item.selling_price)
                    : item.unit_of_measure}
            </p>
            <BarcodeSvg value={item.barcode || item.sku} />
        </div>
    );
}

export default function BarcodesIndex({ products = [], search: initialSearch = '' }) {
    const { t } = usePreferences();
    const [search, setSearch] = useState(initialSearch);
    const confirm = useConfirm();
    const [copies, setCopies] = useState(() => {
        const init = {};
        products.forEach((p) => {
            init[p.id] = 1;
        });
        return init;
    });

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/head/inventory/barcodes', search.trim() ? { search: search.trim() } : {}, {
            preserveState: true,
            replace: true,
        });
    };

    const labels = useMemo(() => {
        const result = [];
        products.forEach((p) => {
            const count = Math.max(0, Math.min(30, Number(copies[p.id] ?? 1)));
            for (let i = 0; i < count; i += 1) {
                result.push({ ...p, key: `${p.id}-${i}` });
            }
        });
        return result;
    }, [products, copies]);

    const setAllCopies = async (value) => {
        if (products.length === 0) return;
        const isClear = value === 0;
        const ok = await confirm({
            title: isClear ? t('head.bar.clear_confirm_title') : t('head.bar.reset_confirm_title'),
            message: isClear ? t('head.bar.clear_confirm_msg') : t('head.bar.reset_confirm_msg'),
            confirmLabel: isClear ? t('head.bar.clear_all') : t('head.bar.reset_all'),
            tone: isClear ? 'rose' : 'amber',
            details: [
                {
                    label: t('head.bar.products_affected'),
                    value: t('head.bar.products_val', { count: products.length }),
                },
                {
                    label: t('head.bar.current_queued'),
                    value: t('head.bar.labels_val', { count: labels.length }),
                },
            ],
        });
        if (!ok) return;

        const next = {};
        products.forEach((p) => {
            next[p.id] = value;
        });
        setCopies(next);
    };

    const productPickerPagination = useClientPagination(
        products,
        12,
        `${initialSearch}|${products.length}`
    );
    const labelPagination = useClientPagination(labels, 12, `${initialSearch}|${labels.length}`);

    const handlePrintLabels = async () => {
        if (labels.length === 0) return;
        const ok = await confirm({
            title: t('head.bar.print_confirm_title'),
            message: t('head.bar.print_confirm_msg'),
            confirmLabel: t('head.bar.print_confirm_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('head.bar.total_stickers'),
                    value: t('head.bar.labels_val', { count: labels.length }),
                },
                {
                    label: t('head.bar.products_listed'),
                    value: t('head.bar.products_val', { count: products.length }),
                },
            ],
        });
        if (!ok) return;
        setTimeout(() => window.print(), 80);
    };

    return (
        <AppLayout title="Printable Barcode Sticker Labels">
            <div className="ss-card p-4 mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 print:hidden">
                <form
                    onSubmit={handleSearch}
                    className="flex flex-col sm:flex-row sm:items-end gap-2.5 flex-1 max-w-lg"
                >
                    <div className="flex-1">
                        <FieldLabel icon={Search}>{t('head.bar.filter_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('head.bar.filter_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <button
                        type="submit"
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0"
                    >
                        <Filter className="h-3.5 w-3.5" />
                        {t('head.bar.filter_btn')}
                    </button>
                </form>

                <button
                    type="button"
                    onClick={handlePrintLabels}
                    disabled={labels.length === 0}
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                >
                    <Printer className="h-3.5 w-3.5" />
                    {t('head.bar.print_btn', { count: labels.length })}
                </button>
            </div>

            <div className="ss-card mb-6 overflow-hidden print:hidden">
                <CardHeader
                    icon={Barcode}
                    title={t('head.bar.qty_title', { count: products.length })}
                    subtitle={t('head.bar.qty_sub')}
                    tone="slate"
                    compact
                    action={
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => setAllCopies(1)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 cursor-pointer"
                            >
                                <RotateCcw className="h-3 w-3" />
                                {t('head.bar.reset_all')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setAllCopies(0)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                                <Trash2 className="h-3 w-3" />
                                {t('head.bar.clear_all')}
                            </button>
                        </div>
                    }
                />
                <div className="ss-card-body">
                    <div className="flex flex-wrap gap-3">
                        {productPickerPagination.paginatedItems.map((p) => (
                            <label
                                key={p.id}
                                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                            >
                                <span className="font-medium text-slate-700 max-w-[160px] truncate">
                                    {p.name}
                                </span>
                                <input
                                    type="number"
                                    min="0"
                                    max="30"
                                    placeholder="1"
                                    value={copies[p.id] ?? 1}
                                    onChange={(e) =>
                                        setCopies((prev) => ({ ...prev, [p.id]: e.target.value }))
                                    }
                                    className="ss-input-sm w-16 text-center font-mono"
                                />
                            </label>
                        ))}
                        {products.length === 0 && (
                            <div className="w-full">
                                <EmptyState
                                    icon={PackageSearch}
                                    tone="amber"
                                    compact
                                    title={t('head.bar.empty_prod_title')}
                                    description={
                                        search || initialSearch
                                            ? t('head.bar.empty_prod_search_desc')
                                            : t('head.bar.empty_prod_desc')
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
                                                          '/head/inventory/barcodes',
                                                          {},
                                                          { preserveState: true, replace: true }
                                                      );
                                                  },
                                              }
                                            : null
                                    }
                                />
                            </div>
                        )}
                    </div>
                </div>
                <ClientPagination
                    pagination={productPickerPagination}
                    perPageOptions={[12, 24, 48]}
                    itemLabel={t('pos.item_products')}
                    compact
                />
            </div>

            <div className="print:hidden space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {labelPagination.paginatedItems.map((item) => (
                        <BarcodeLabelCard key={item.key} item={item} />
                    ))}
                    {labels.length === 0 && (
                        <div className="col-span-full ss-card p-6">
                            <EmptyState
                                icon={Barcode}
                                tone="slate"
                                title={t('head.bar.empty_queue_title')}
                                description={t('head.bar.empty_queue_desc')}
                                action={
                                    products.length > 0
                                        ? {
                                              label: t('head.bar.reset_all'),
                                              icon: RotateCcw,
                                              variant: 'secondary',
                                              onClick: () => setAllCopies(1),
                                          }
                                        : null
                                }
                            />
                        </div>
                    )}
                </div>

                {labels.length > 0 && (
                    <div className="ss-card overflow-hidden">
                        <ClientPagination
                            pagination={labelPagination}
                            perPageOptions={[12, 24, 48, 96]}
                            itemLabel={t('head.bar.item_labels')}
                        />
                    </div>
                )}
            </div>

            <div className="hidden print:grid print:grid-cols-3 gap-3">
                {labels.map((item) => (
                    <BarcodeLabelCard key={`print-${item.key}`} item={item} />
                ))}
            </div>
        </AppLayout>
    );
}
