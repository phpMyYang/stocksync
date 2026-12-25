import { Banknote, CheckCircle2, ShoppingCart, Trash2, User } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import EmptyState from '../ui/EmptyState';
import { CardHeader } from '../ui/Card';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PosCartPanel({
    cart = [],
    cartTotal = 0,
    customerName = '',
    onCustomerNameChange,
    amountTendered = '',
    onAmountTenderedChange,
    tenderedNum = 0,
    changeAmount = 0,
    checkingOut = false,
    onUpdateQty,
    onClearCart,
    onSubmitCheckout,
    errors = {},
}) {
    const { t } = usePreferences();

    return (
        <form onSubmit={onSubmitCheckout} className="ss-card p-5 h-fit space-y-4">
            <CardHeader
                icon={ShoppingCart}
                title={t('pos.cart.title')}
                tone="emerald"
                bordered={false}
                action={
                    cart.length > 0 && (
                        <button
                            type="button"
                            onClick={onClearCart}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('pos.cart.clear')}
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
                                {formatCurrency(product.selling_price)} × {quantity} ={' '}
                                {formatCurrency(Number(product.selling_price) * quantity)}
                            </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, -1)}
                                className="h-6 w-6 rounded border border-slate-300 text-xs font-bold cursor-pointer"
                            >
                                -
                            </button>
                            <span className="w-6 text-center font-mono text-xs font-semibold">
                                {quantity}
                            </span>
                            <button
                                type="button"
                                onClick={() => onUpdateQty(product.id, 1)}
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
                        title={t('pos.cart.empty_title')}
                        description={t('pos.cart.empty_desc')}
                    />
                )}
            </div>
            <FieldError message={errors.items} />

            <div className="border-t border-slate-200 pt-3 space-y-3">
                <div className="flex justify-between gap-2 text-base font-extrabold text-slate-900">
                    <span>{t('pos.cart.total_due')}</span>
                    <span className="ss-money text-emerald-700 shrink-0">
                        {formatCurrency(cartTotal)}
                    </span>
                </div>

                <div>
                    <FieldLabel icon={User} value={customerName} maxLength={150}>
                        {t('pos.cart.buyer_label')}
                    </FieldLabel>
                    <input
                        type="text"
                        maxLength={150}
                        value={customerName}
                        onChange={(e) => onCustomerNameChange(e.target.value)}
                        className="ss-input"
                        placeholder={t('pos.cart.buyer_placeholder')}
                    />
                    <FieldError message={errors.customer_name} />
                </div>

                <div>
                    <FieldLabel icon={Banknote} required>
                        {t('pos.cart.cash_label')}
                    </FieldLabel>
                    <input
                        type="number"
                        step="0.01"
                        min={cartTotal > 0 ? cartTotal.toFixed(2) : '0'}
                        max="99999999.99"
                        required
                        value={amountTendered}
                        onChange={(e) => onAmountTenderedChange(e.target.value)}
                        className="ss-input text-base font-mono font-bold"
                        placeholder="0.00"
                    />
                    <FieldError message={errors.amount_tendered} />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            disabled={cart.length === 0 || cartTotal <= 0}
                            onClick={() => onAmountTenderedChange(cartTotal.toFixed(2))}
                            className="rounded border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed px-2 py-1 text-[11px] font-semibold text-emerald-800 cursor-pointer transition"
                        >
                            {t('pos.cart.exact_btn')}
                            {cartTotal > 0 ? ` (${formatCurrency(cartTotal)})` : ''}
                        </button>
                        {[50, 100, 200, 500, 1000].map((bill) => (
                            <button
                                key={bill}
                                type="button"
                                onClick={() => onAmountTenderedChange(String(bill))}
                                className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-mono text-slate-700 cursor-pointer"
                            >
                                ₱{bill}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>{t('pos.cart.change_label')}</span>
                    <span className="ss-money text-emerald-700 shrink-0">
                        {formatCurrency(changeAmount)}
                    </span>
                </div>

                <button
                    type="submit"
                    disabled={checkingOut || cart.length === 0}
                    className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                    <CheckCircle2 className="h-4 w-4" />
                    {checkingOut ? t('pos.cart.processing') : t('pos.cart.complete_btn')}
                </button>
            </div>
        </form>
    );
}
