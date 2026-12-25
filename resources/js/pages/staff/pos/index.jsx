import { useEffect, useMemo, useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import { Layers, Package, PackageSearch, Plus, RotateCcw, ScanBarcode, Search } from 'lucide-react';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import AppLayout from '../../../layouts/AppLayout';
import ReceiptModal from '../../../components/pos/ReceiptModal';
import VoidSaleModal from '../../../components/pos/VoidSaleModal';
import ShiftSalesTable from '../../../components/pos/ShiftSalesTable';
import PosShiftStatusBar from '../../../components/pos/PosShiftStatusBar';
import PosCartPanel from '../../../components/pos/PosCartPanel';
import { CloseShiftModal, OpenShiftCard } from '../../../components/pos/ShiftPanel';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';
import { formatCurrency } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function StaffPosIndex({
    activeShift = null,
    shiftStats = {},
    products = [],
    scanCatalog = [],
    categories = [],
    shiftSales = [],
    heads = [],
    branding = {},
    lastReceipt = null,
    search: initialSearch = '',
    categoryId: initialCategoryId = '',
}) {
    const { auth, errors: pageErrors = {} } = usePage().props;
    const user = auth?.user;
    const { t } = usePreferences();
    const [search, setSearch] = useState(initialSearch);
    const [categoryId, setCategoryId] = useState(initialCategoryId);
    const [scanCode, setScanCode] = useState('');
    const [cart, setCart] = useState([]);
    const [customerName, setCustomerName] = useState('');
    const [amountTendered, setAmountTendered] = useState('');
    const [checkingOut, setCheckingOut] = useState(false);
    const [showCloseModal, setShowCloseModal] = useState(false);
    const [receiptSale, setReceiptSale] = useState(lastReceipt);
    const [voidTarget, setVoidTarget] = useState(null);
    const firstRender = useRef(true);
    const confirm = useConfirm();
    const productPagination = useClientPagination(
        products,
        12,
        `${search}|${categoryId}|${products.length}`
    );

    const categoryOptions = useMemo(
        () => [
            { value: '', label: t('pos.category_all') },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
        ],
        [categories, t]
    );

    useEffect(() => {
        if (lastReceipt) {
            setReceiptSale(lastReceipt);
        }
    }, [lastReceipt]);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            const params = {};
            if (search.trim()) params.search = search.trim();
            if (categoryId) params.category_id = categoryId;
            router.get('/staff/pos', params, {
                preserveState: true,
                replace: true,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [search, categoryId]);

    const addToCart = (product) => {
        if (product.stock_quantity <= 0) {
            sileo.error({
                title: t('pos.toast_oos_title'),
                description: t('pos.toast_oos_desc', { name: product.name }),
            });
            return;
        }
        setCart((prev) => {
            const existing = prev.find((i) => i.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock_quantity) {
                    sileo.warning({
                        title: t('pos.toast_limit_title'),
                        description: t('pos.toast_limit_desc', {
                            count: product.stock_quantity,
                            name: product.name,
                        }),
                    });
                    return prev;
                }
                return prev.map((i) =>
                    i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
    };

    const updateQty = (productId, delta) => {
        setCart((prev) =>
            prev
                .map((item) => {
                    if (item.product.id !== productId) return item;
                    const next = item.quantity + delta;
                    if (next > item.product.stock_quantity) return item;
                    return { ...item, quantity: next };
                })
                .filter((item) => item.quantity > 0)
        );
    };

    const handleBarcodeScan = (e) => {
        e.preventDefault();
        const code = scanCode.trim().toLowerCase();
        if (!code) return;

        const lookupPool = scanCatalog.length > 0 ? scanCatalog : products;
        const match = lookupPool.find(
            (p) => (p.barcode && p.barcode.toLowerCase() === code) || p.sku.toLowerCase() === code
        );

        if (match) {
            addToCart(match);
            setScanCode('');
        } else {
            sileo.error({
                title: t('pos.toast_not_found_title'),
                description: t('pos.toast_not_found_desc', { code: scanCode.trim() }),
            });
        }
    };

    const cartTotal = useMemo(
        () =>
            cart.reduce((sum, item) => sum + Number(item.product.selling_price) * item.quantity, 0),
        [cart]
    );

    const clearCart = async () => {
        if (cart.length === 0) return;
        const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
        const ok = await confirm({
            title: t('pos.cart.clear_title'),
            message: t('pos.cart.clear_msg'),
            confirmLabel: t('pos.cart.clear_confirm'),
            tone: 'rose',
            details: [
                {
                    label: t('pos.cart.items_in_cart'),
                    value: t('pos.cart.items_summary', { count: itemCount, lines: cart.length }),
                },
                { label: t('pos.cart.total_label'), value: formatCurrency(cartTotal) },
            ],
        });
        if (!ok) return;
        setCart([]);
    };

    const tenderedNum = Number(amountTendered || 0);
    const changeAmount = Math.max(0, tenderedNum - cartTotal);
    const hasFilter = Boolean(search.trim() || categoryId);

    const submitCheckout = async (e) => {
        e.preventDefault();
        if (cart.length === 0 || tenderedNum < cartTotal) return;

        const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
        const ok = await confirm({
            title: t('pos.checkout.confirm_title'),
            message: t('pos.checkout.confirm_msg'),
            confirmLabel: t('pos.checkout.confirm_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('pos.checkout.buyer'),
                    value: customerName.trim() || t('pos.cart.buyer_placeholder'),
                },
                {
                    label: t('pos.checkout.items'),
                    value: t('pos.cart.items_summary', { count: itemCount, lines: cart.length }),
                },
                { label: t('pos.cart.total_due'), value: formatCurrency(cartTotal) },
                {
                    label: t('pos.checkout.cash_change'),
                    value: `${formatCurrency(tenderedNum)} / ${formatCurrency(changeAmount)}`,
                },
            ],
        });
        if (!ok) return;

        setCheckingOut(true);
        router.post(
            '/staff/pos/checkout',
            {
                customer_name: customerName || null,
                amount_tendered: tenderedNum,
                items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setCart([]);
                    setCustomerName('');
                    setAmountTendered('');
                },
                onFinish: () => setCheckingOut(false),
            }
        );
    };

    return (
        <AppLayout title="School Supplies POS Counter">
            <div className={receiptSale ? 'print:hidden' : ''}>
                {!activeShift ? (
                    <OpenShiftCard />
                ) : (
                    <>
                        <PosShiftStatusBar
                            activeShift={activeShift}
                            shiftStats={shiftStats}
                            onEndShift={() => setShowCloseModal(true)}
                        />

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                            <div className="lg:col-span-2 space-y-4">
                                <div className="ss-card p-4 space-y-3.5">
                                    <div>
                                        <FieldLabel icon={ScanBarcode}>
                                            {t('pos.scanner_label')}
                                        </FieldLabel>
                                        <form onSubmit={handleBarcodeScan} className="flex gap-2">
                                            <input
                                                type="text"
                                                value={scanCode}
                                                onChange={(e) => setScanCode(e.target.value)}
                                                placeholder={t('pos.scanner_placeholder')}
                                                className="ss-input flex-1 min-w-0 border-emerald-300 bg-emerald-50/40 font-mono"
                                            />
                                            <button
                                                type="submit"
                                                className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 px-4"
                                            >
                                                <Plus className="h-3.5 w-3.5" />
                                                {t('pos.add_btn')}
                                            </button>
                                        </form>
                                    </div>
                                    <div className="pt-3 border-t border-emerald-100 flex flex-col sm:flex-row sm:items-end gap-3">
                                        <div className="flex-1 min-w-0">
                                            <FieldLabel icon={Search}>
                                                {t('pos.search_label')}
                                            </FieldLabel>
                                            <input
                                                type="text"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                placeholder={t('pos.search_placeholder')}
                                                className="ss-input"
                                            />
                                        </div>
                                        <div className="w-full sm:w-56 shrink-0">
                                            <FieldLabel icon={Layers}>
                                                {t('pos.category_label')}
                                            </FieldLabel>
                                            <PremiumSelect
                                                searchable
                                                value={categoryId}
                                                onChange={setCategoryId}
                                                options={categoryOptions}
                                                placeholder={t('pos.category_all')}
                                                searchPlaceholder={t('pos.category_search')}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                    {productPagination.paginatedItems.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            disabled={p.stock_quantity <= 0}
                                            onClick={() => addToCart(p)}
                                            className="text-left ss-card hover:border-emerald-400 disabled:opacity-50 p-3.5 transition cursor-pointer flex flex-col justify-between"
                                        >
                                            <div className="flex items-start gap-2.5">
                                                {p.image_path ? (
                                                    <img
                                                        src={`/storage/${p.image_path}`}
                                                        alt={p.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-10 w-10 rounded-lg object-cover border border-emerald-100 shrink-0"
                                                    />
                                                ) : (
                                                    <span className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 inline-flex items-center justify-center shrink-0">
                                                        <Package className="h-4 w-4" />
                                                    </span>
                                                )}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <span className="font-semibold text-sm text-slate-900 line-clamp-2">
                                                            {p.name}
                                                        </span>
                                                        <span className="ss-money text-sm font-bold text-emerald-700 shrink-0">
                                                            {formatCurrency(p.selling_price)}
                                                        </span>
                                                    </div>
                                                    <p className="font-mono text-[11px] text-slate-400 mt-0.5 truncate">
                                                        {p.sku}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="mt-3 flex items-center justify-between gap-2 text-[11px]">
                                                <span className="text-slate-500 truncate min-w-0">
                                                    {p.category?.name}
                                                </span>
                                                <span
                                                    className={`font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                                        p.stock_quantity <= 0
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : 'bg-emerald-50 text-emerald-800'
                                                    }`}
                                                >
                                                    {t('pos.stock_badge', {
                                                        count: p.stock_quantity,
                                                    })}
                                                </span>
                                            </div>
                                        </button>
                                    ))}
                                    {products.length === 0 && (
                                        <div className="col-span-full ss-card p-6">
                                            <EmptyState
                                                icon={PackageSearch}
                                                tone="amber"
                                                title={
                                                    hasFilter
                                                        ? t('pos.empty_search_title')
                                                        : t('pos.empty_catalog_title')
                                                }
                                                description={
                                                    hasFilter
                                                        ? t('pos.empty_search_desc')
                                                        : t('pos.empty_catalog_desc')
                                                }
                                                action={
                                                    hasFilter
                                                        ? {
                                                              label: t('pos.clear_search'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  setCategoryId('');
                                                              },
                                                          }
                                                        : null
                                                }
                                            />
                                        </div>
                                    )}
                                </div>

                                {products.length > 0 && (
                                    <div className="ss-card overflow-hidden">
                                        <ClientPagination
                                            pagination={productPagination}
                                            perPageOptions={[9, 12, 24, 48]}
                                            itemLabel={t('pos.item_products')}
                                            compact
                                        />
                                    </div>
                                )}
                            </div>

                            <PosCartPanel
                                cart={cart}
                                cartTotal={cartTotal}
                                customerName={customerName}
                                onCustomerNameChange={setCustomerName}
                                amountTendered={amountTendered}
                                onAmountTenderedChange={setAmountTendered}
                                tenderedNum={tenderedNum}
                                changeAmount={changeAmount}
                                checkingOut={checkingOut}
                                onUpdateQty={updateQty}
                                onClearCart={clearCart}
                                onSubmitCheckout={submitCheckout}
                                errors={pageErrors}
                            />
                        </div>

                        <ShiftSalesTable
                            shiftSales={shiftSales}
                            onSelectReceipt={setReceiptSale}
                            onSelectVoid={setVoidTarget}
                        />
                    </>
                )}
            </div>

            <ReceiptModal
                sale={receiptSale}
                branding={branding}
                fallbackCashier={user?.name}
                fallbackShift={activeShift?.shift_number}
                onClose={() => setReceiptSale(null)}
            />

            <VoidSaleModal sale={voidTarget} heads={heads} onClose={() => setVoidTarget(null)} />

            {showCloseModal && (
                <CloseShiftModal
                    shift={activeShift}
                    pendingVoidsCount={shiftStats.pending_voids_count || 0}
                    onClose={() => setShowCloseModal(false)}
                />
            )}
        </AppLayout>
    );
}
