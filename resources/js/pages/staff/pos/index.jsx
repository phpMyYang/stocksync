import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { formatCurrency } from '../../../lib/format';
import PosShiftStatusBar from '../../../components/pos/PosShiftStatusBar';
import { router, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import {
    Banknote,
    CheckCircle2,
    Lock,
    PackageSearch,
    Plus,
    RotateCcw,
    ScanBarcode,
    Search,
    ShoppingCart,
    Trash2,
    User,
} from 'lucide-react';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import AppLayout from '../../../layouts/AppLayout';
import ReceiptModal from '../../../components/pos/ReceiptModal';
import VoidSaleModal from '../../../components/pos/VoidSaleModal';
import ShiftSalesTable from '../../../components/pos/ShiftSalesTable';
import { CloseShiftModal, OpenShiftCard } from '../../../components/pos/ShiftPanel';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';

export default function StaffPosIndex({
    activeShift = null,
    products = [],
    shiftSales = [],
    heads = [],
    branding = {},
    lastReceipt = null,
    search: initialSearch = '',
}) {
    const user = usePage().props.auth?.user;
    const [search, setSearch] = useState(initialSearch);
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
    const productPagination = useClientPagination(products, 12, `${search}|${products.length}`);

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
            router.get('/staff/pos', search ? { search } : {}, {
                preserveState: true,
                replace: true,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const addToCart = (product) => {
        if (product.stock_quantity <= 0) {
            sileo.error({
                title: 'Out of Stock',
                description: `${product.name} has no available stock.`,
            });
            return;
        }
        setCart((prev) => {
            const existing = prev.find((i) => i.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock_quantity) {
                    sileo.warning({
                        title: 'Stock Limit Reached',
                        description: `Only ${product.stock_quantity} left for ${product.name}.`,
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

        const match = products.find(
            (p) => (p.barcode && p.barcode.toLowerCase() === code) || p.sku.toLowerCase() === code
        );

        if (match) {
            addToCart(match);
            setScanCode('');
        } else {
            sileo.error({
                title: 'Item Not Found',
                description: `No active POS item matches "${scanCode.trim()}".`,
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
            title: 'Clear Current POS Cart?',
            message: 'All scanned items in the current cart will be removed.',
            confirmLabel: 'Clear Cart',
            tone: 'rose',
            details: [
                {
                    label: 'Items in Cart',
                    value: `${itemCount} pc(s) across ${cart.length} line(s)`,
                },
                { label: 'Cart Total', value: formatCurrency(cartTotal) },
            ],
        });
        if (!ok) return;
        setCart([]);
    };

    const tenderedNum = Number(amountTendered || 0);
    const changeAmount = Math.max(0, tenderedNum - cartTotal);

    const submitCheckout = async (e) => {
        e.preventDefault();
        if (cart.length === 0 || tenderedNum < cartTotal) return;

        const itemCount = cart.reduce((sum, i) => sum + i.quantity, 0);
        const ok = await confirm({
            title: 'Complete POS Sale & Print Receipt?',
            message: 'Items will be deducted from inventory and added to your active shift cash.',
            confirmLabel: 'Complete Sale',
            tone: 'emerald',
            details: [
                { label: 'Buyer', value: customerName.trim() || 'Walk-in student' },
                { label: 'Items', value: `${itemCount} pc(s) across ${cart.length} line(s)` },
                { label: 'Total Due', value: formatCurrency(cartTotal) },
                {
                    label: 'Cash / Change',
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
                            onEndShift={() => setShowCloseModal(true)}
                        />

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                            <div className="lg:col-span-2 space-y-4">
                                <div className="ss-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <FieldLabel icon={ScanBarcode}>
                                            Barcode / SKU Scanner
                                        </FieldLabel>
                                        <form onSubmit={handleBarcodeScan} className="flex gap-2">
                                            <input
                                                type="text"
                                                value={scanCode}
                                                onChange={(e) => setScanCode(e.target.value)}
                                                placeholder="Scan Barcode / SKU + Enter..."
                                                className="ss-input flex-1 border-emerald-300 bg-emerald-50/40 font-mono"
                                            />
                                            <button
                                                type="submit"
                                                className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                                            >
                                                <Plus className="h-3.5 w-3.5" />
                                                Add
                                            </button>
                                        </form>
                                    </div>
                                    <div>
                                        <FieldLabel icon={Search}>
                                            Search School Supplies
                                        </FieldLabel>
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search school supplies..."
                                            className="ss-input"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                    {productPagination.paginatedItems.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            disabled={p.stock_quantity <= 0}
                                            onClick={() => addToCart(p)}
                                            className="text-left ss-card hover:border-emerald-400 hover:-translate-y-0.5 disabled:opacity-50 p-3.5 transition-all cursor-pointer flex flex-col justify-between"
                                        >
                                            <div>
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
                                            <div className="mt-3 flex items-center justify-between text-[11px]">
                                                <span className="text-slate-500 truncate min-w-0">
                                                    {p.category?.name}
                                                </span>
                                                <span
                                                    className={`font-mono font-bold px-2 py-0.5 rounded-full ${
                                                        p.stock_quantity <= 0
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : 'bg-emerald-50 text-emerald-800'
                                                    }`}
                                                >
                                                    Stock: {p.stock_quantity}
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
                                                    search
                                                        ? 'No matching POS items'
                                                        : 'No school supplies available for sale'
                                                }
                                                description={
                                                    search
                                                        ? 'No active POS products matched your search. Try another name, SKU, or clear the search.'
                                                        : 'Ask your Operations Head to tag active items as School Supply Sale in the Master Catalog.'
                                                }
                                                action={
                                                    search
                                                        ? {
                                                              label: 'Clear Search',
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => setSearch(''),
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
                                            itemLabel="products"
                                            compact
                                        />
                                    </div>
                                )}
                            </div>

                            <form onSubmit={submitCheckout} className="ss-card p-5 h-fit space-y-4">
                                <CardHeader
                                    icon={ShoppingCart}
                                    title="Current Cart"
                                    tone="emerald"
                                    compact
                                    bordered={false}
                                    action={
                                        cart.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={clearCart}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Clear
                                            </button>
                                        )
                                    }
                                />

                                <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                                    {cart.map(({ product, quantity }) => (
                                        <div
                                            key={product.id}
                                            className="py-2.5 flex items-center justify-between gap-2"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-xs font-semibold text-slate-900 truncate">
                                                    {product.name}
                                                </p>
                                                <p className="text-[11px] ss-money text-slate-500 truncate">
                                                    {formatCurrency(product.selling_price)} ×{' '}
                                                    {quantity} ={' '}
                                                    {formatCurrency(
                                                        Number(product.selling_price) * quantity
                                                    )}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQty(product.id, -1)}
                                                    className="h-6 w-6 rounded border border-slate-300 text-xs font-bold cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <span className="w-6 text-center font-mono text-xs font-semibold">
                                                    {quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateQty(product.id, 1)}
                                                    className="h-6 w-6 rounded border border-slate-300 text-xs font-bold cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {cart.length === 0 && (
                                        <EmptyState
                                            icon={ShoppingCart}
                                            tone="slate"
                                            compact
                                            title="Cart is empty"
                                            description="Scan a product barcode or tap any school supply tile to start a sale."
                                        />
                                    )}
                                </div>

                                <div className="border-t border-slate-200 pt-3 space-y-3">
                                    <div className="flex justify-between text-base font-extrabold text-slate-900">
                                        <span>Total Due</span>
                                        <span className="ss-money text-emerald-700 shrink-0">
                                            {formatCurrency(cartTotal)}
                                        </span>
                                    </div>

                                    <div>
                                        <FieldLabel
                                            icon={User}
                                            value={customerName}
                                            maxLength={150}
                                        >
                                            Student / Buyer Name
                                        </FieldLabel>
                                        <input
                                            type="text"
                                            maxLength={150}
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            className="ss-input"
                                            placeholder="Walk-in student"
                                        />
                                    </div>

                                    <div>
                                        <FieldLabel icon={Banknote} required>
                                            Cash Tendered (₱)
                                        </FieldLabel>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            required
                                            value={amountTendered}
                                            onChange={(e) => setAmountTendered(e.target.value)}
                                            className="ss-input text-base font-mono font-bold"
                                            placeholder="0.00"
                                        />
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setAmountTendered(cartTotal.toFixed(2))
                                                }
                                                className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 cursor-pointer"
                                            >
                                                Exact
                                            </button>
                                            {[50, 100, 200, 500, 1000].map((bill) => (
                                                <button
                                                    key={bill}
                                                    type="button"
                                                    onClick={() => setAmountTendered(String(bill))}
                                                    className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-mono text-slate-700 cursor-pointer"
                                                >
                                                    ₱{bill}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex justify-between text-xs font-semibold text-slate-600">
                                        <span>Change</span>
                                        <span className="ss-money text-emerald-700 shrink-0">
                                            {formatCurrency(changeAmount)}
                                        </span>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={
                                            checkingOut ||
                                            cart.length === 0 ||
                                            tenderedNum < cartTotal
                                        }
                                        className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                                    >
                                        <CheckCircle2 className="h-4 w-4" />
                                        {checkingOut
                                            ? 'Processing Sale...'
                                            : 'Complete Sale & Print Receipt'}
                                    </button>
                                </div>
                            </form>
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
                <CloseShiftModal shift={activeShift} onClose={() => setShowCloseModal(false)} />
            )}
        </AppLayout>
    );
}
