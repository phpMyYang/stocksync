import { useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpDown,
    Hash,
    MessageSquareWarning,
    Package,
    Send,
    SlidersHorizontal,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import PremiumSelect from '../ui/PremiumSelect';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StockAdjustmentForm({ products = [], typeOptions = [] }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const form = useForm({
        product_id: '',
        adjustment_type: '',
        direction: 'out',
        quantity: '1',
        reason: '',
    });

    const directionOptions = useMemo(
        () => [
            { value: 'out', label: t('head.adj.dir_out') },
            { value: 'in', label: t('head.adj.dir_in') },
        ],
        [t]
    );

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

    const isAuditVariance = form.data.adjustment_type === 'audit_variance';

    const submit = async (e) => {
        e.preventDefault();
        const prod = products.find((p) => String(p.id) === String(form.data.product_id));
        const sign = isAuditVariance && form.data.direction === 'in' ? '+' : '-';
        const ok = await confirm({
            title: t('head.adj.confirm_submit_title'),
            message: t('head.adj.confirm_submit_msg'),
            confirmLabel: t('head.adj.submit_btn'),
            tone: 'amber',
            details: [
                {
                    label: t('staff.stock.product_label'),
                    value: prod ? `${prod.sku} — ${prod.name}` : '-',
                },
                { label: t('head.prod.col_type'), value: form.data.adjustment_type },
                { label: t('head.adj.delta_label'), value: `${sign}${form.data.quantity}` },
            ],
        });
        if (!ok) return;
        form.post('/head/inventory/adjustments', {
            preserveScroll: true,
            onSuccess: () => form.reset('quantity', 'reason'),
        });
    };

    return (
        <form onSubmit={submit} className="ss-card overflow-hidden mb-6">
            <CardHeader
                icon={SlidersHorizontal}
                title={t('head.adj.form_title')}
                subtitle={t('head.adj.form_sub')}
                tone="amber"
            />
            <div className="ss-card-body space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                    <div
                        className={
                            isAuditVariance
                                ? 'sm:col-span-2 lg:col-span-5'
                                : 'sm:col-span-2 lg:col-span-6'
                        }
                    >
                        <FieldLabel icon={Package} required>
                            {t('staff.stock.product_label')}
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={form.data.product_id}
                            onChange={(val) => form.setData('product_id', val)}
                            options={productOptions}
                            placeholder={t('staff.stock.product_placeholder')}
                            searchPlaceholder={t('staff.stock.product_search')}
                        />
                        <FieldError message={form.errors.product_id} />
                    </div>
                    <div className={isAuditVariance ? 'lg:col-span-3' : 'lg:col-span-4'}>
                        <FieldLabel icon={AlertTriangle} required>
                            {t('head.prod.col_type')}
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable={false}
                            value={form.data.adjustment_type}
                            onChange={(val) => form.setData('adjustment_type', val)}
                            options={typeOptions}
                            placeholder={t('head.adj.type_placeholder')}
                        />
                        <FieldError message={form.errors.adjustment_type} />
                    </div>
                    {isAuditVariance && (
                        <div className="lg:col-span-2">
                            <FieldLabel icon={ArrowUpDown} required>
                                {t('head.adj.direction_label')}
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable={false}
                                value={form.data.direction}
                                onChange={(val) => form.setData('direction', val)}
                                options={directionOptions}
                                placeholder={t('head.adj.direction_placeholder')}
                            />
                            <FieldError message={form.errors.direction} />
                        </div>
                    )}
                    <div className="lg:col-span-2">
                        <FieldLabel icon={Hash} required>
                            {t('staff.stock.quantity_label')}
                        </FieldLabel>
                        <input
                            type="number"
                            min="1"
                            max="100000"
                            required
                            placeholder="1"
                            value={form.data.quantity}
                            onChange={(e) => form.setData('quantity', e.target.value)}
                            className="ss-input font-mono"
                        />
                        <FieldError message={form.errors.quantity} />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                    <div className="flex-1 min-w-[240px]">
                        <FieldLabel
                            icon={MessageSquareWarning}
                            required
                            value={form.data.reason}
                            maxLength={500}
                        >
                            {t('head.adj.reason_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            minLength={5}
                            maxLength={500}
                            value={form.data.reason}
                            onChange={(e) => form.setData('reason', e.target.value)}
                            placeholder={t('head.adj.reason_placeholder')}
                            className="ss-input"
                        />
                        <FieldError message={form.errors.reason} />
                    </div>
                    <button
                        type="submit"
                        disabled={form.processing || products.length === 0}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 sm:mt-5"
                    >
                        <Send className="h-3.5 w-3.5" />
                        {t('head.adj.submit_btn')}
                    </button>
                </div>
            </div>
        </form>
    );
}
