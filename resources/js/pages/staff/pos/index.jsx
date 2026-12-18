import { useEffect, useMemo, useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import AppLayout from '../../../layouts/AppLayout';
import ReceiptModal from '../../../components/pos/ReceiptModal';
import VoidSaleModal from '../../../components/pos/VoidSaleModal';
import { CloseShiftModal, OpenShiftCard } from '../../../components/pos/ShiftPanel';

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

    const tenderedNum = Number(amountTendered || 0);
    const changeAmount = Math.max(0, tenderedNum - cartTotal);

    const submitCheckout = (e) => {
        e.preventDefault();
        if (cart.length === 0 || tenderedNum < cartTotal) return;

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
                        <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-4 text-xs">
                                <div>
                                    <span className="text-slate-400 uppercase font-semibold block">
                                        Active Shift
                                    </span>
                                    <span className="font-mono font-bold text-slate-900">
                                        {activeShift.shift_number}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-slate-400 uppercase font-semibold block">
                                        Opening Float
                                    </span>
                                    <span className="font-mono font-semibold text-slate-700">
                                        ₱{Number(activeShift.opening_cash).toFixed(2)}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-slate-400 uppercase font-semibold block">
                                        Expected Drawer
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700">
                                        ₱{Number(activeShift.expected_cash).toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCloseModal(true)}
                                className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold px-3.5 py-2 cursor-pointer"
                            >
                                End Shift &amp; Declare Cash
                            </button>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                            <div className="lg:col-span-2 space-y-4">
                                <div className="rounded-xl bg-white border border-emerald-100 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <form onSubmit={handleBarcodeScan} className="flex gap-2">
                                        <input
                                            type="text"
                                            value={scanCode}
                                            onChange={(e) => setScanCode(e.target.value)}
                                            placeholder="Scan Barcode / SKU + Enter..."
                                            className="flex-1 rounded-lg border border-emerald-300 bg-emerald-50/40 px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-200"
                                        />
                                        <button
                                            type="submit"
                                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 cursor-pointer"
                                        >
                                            Add
                                        </button>
                                    </form>
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Search school supplies..."
                                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                                    {products.map((p) => (
                                        <button
                                            key={p.id}
                                            type="button"
                                            disabled={p.stock_quantity <= 0}
                                            onClick={() => addToCart(p)}
                                            className="text-left rounded-xl bg-white border border-emerald-100 hover:border-emerald-400 disabled:opacity-50 p-3.5 transition cursor-pointer flex flex-col justify-between"
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="font-semibold text-sm text-slate-900 line-clamp-2">
                                                        {p.name}
                                                    </span>
                                                    <span className="font-mono text-sm font-bold text-emerald-700 shrink-0">
                                                        ₱{Number(p.selling_price).toFixed(2)}
                                                    </span>
                                                </div>
                                                <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                                                    {p.sku}
                                                </p>
                                            </div>
                                            <div className="mt-3 flex items-center justify-between text-[11px]">
                                                <span className="text-slate-500">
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
                                        <div className="col-span-full rounded-xl bg-white border border-emerald-100 p-8 text-center text-sm text-slate-500">
                                            No active School Supplies for Sale found. Ask Head to
                                            tag items as &ldquo;School Supply Sale&rdquo; in Master
                                            Catalog.
                                        </div>
                                    )}
                                </div>
                            </div>

                            <form
                                onSubmit={submitCheckout}
                                className="rounded-xl bg-white border border-emerald-100 p-5 h-fit space-y-4"
                            >
                                <div className="flex items-center justify-between">
                                    <h2 className="text-base font-bold text-slate-900">
                                        Current Cart
                                    </h2>
                                    {cart.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setCart([])}
                                            className="text-xs text-rose-600 hover:underline cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>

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
                                                <p className="text-[11px] font-mono text-slate-500">
                                                    ₱{Number(product.selling_price).toFixed(2)} ×{' '}
                                                    {quantity} = ₱
                                                    {(
                                                        Number(product.selling_price) * quantity
                                                    ).toFixed(2)}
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
                                        <p className="py-8 text-center text-xs text-slate-400">
                                            Scan a barcode or tap an item to add to cart.
                                        </p>
                                    )}
                                </div>

                                <div className="border-t border-slate-200 pt-3 space-y-3">
                                    <div className="flex justify-between text-base font-extrabold text-slate-900">
                                        <span>Total Due</span>
                                        <span className="font-mono text-emerald-700">
                                            ₱{cartTotal.toFixed(2)}
                                        </span>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 mb-1">
                                            Student / Buyer Name (Optional)
                                        </label>
                                        <input
                                            type="text"
                                            value={customerName}
                                            onChange={(e) => setCustomerName(e.target.value)}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                                            placeholder="Walk-in student"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-slate-600 mb-1">
                                            Cash Tendered (₱)
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            required
                                            value={amountTendered}
                                            onChange={(e) => setAmountTendered(e.target.value)}
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base font-mono font-bold"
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
                                        <span className="font-mono text-emerald-700">
                                            ₱{changeAmount.toFixed(2)}
                                        </span>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={
                                            checkingOut ||
                                            cart.length === 0 ||
                                            tenderedNum < cartTotal
                                        }
                                        className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-2.5 text-sm cursor-pointer"
                                    >
                                        {checkingOut
                                            ? 'Processing Sale...'
                                            : 'Complete Sale & Print Receipt'}
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div className="rounded-xl bg-white border border-emerald-100 p-5 overflow-x-auto">
                            <h2 className="text-base font-bold text-slate-900 mb-3">
                                Current Shift Transactions
                            </h2>
                            <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 uppercase text-slate-500">
                                        <th className="py-2 pr-3">Receipt #</th>
                                        <th className="py-2 px-3">Time</th>
                                        <th className="py-2 px-3">Status</th>
                                        <th className="py-2 px-3 text-right">Total</th>
                                        <th className="py-2 pl-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shiftSales.map((s) => {
                                        const hasPendingVoid = (s.void_requests || []).some(
                                            (r) => r.status === 'pending'
                                        );
                                        return (
                                            <tr key={s.id} className="border-t border-slate-100">
                                                <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                    {s.receipt_number}
                                                </td>
                                                <td className="py-2.5 px-3 text-slate-500">
                                                    {String(s.created_at).slice(11, 19)}
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    <span
                                                        className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                            s.status === 'voided'
                                                                ? 'bg-rose-100 text-rose-700'
                                                                : hasPendingVoid
                                                                  ? 'bg-amber-100 text-amber-800'
                                                                  : 'bg-emerald-100 text-emerald-800'
                                                        }`}
                                                    >
                                                        {hasPendingVoid && s.status !== 'voided'
                                                            ? 'Void Pending'
                                                            : s.status}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 px-3 text-right font-mono font-bold">
                                                    ₱{Number(s.total_amount).toFixed(2)}
                                                </td>
                                                <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setReceiptSale(s)}
                                                        className="rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 cursor-pointer"
                                                    >
                                                        Receipt
                                                    </button>
                                                    {s.status === 'completed' &&
                                                        !hasPendingVoid && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setVoidTarget(s)}
                                                                className="rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 font-semibold text-rose-700 cursor-pointer"
                                                            >
                                                                Void
                                                            </button>
                                                        )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {shiftSales.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="py-6 text-center text-sm text-slate-500"
                                            >
                                                No sales recorded in this shift yet.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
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
