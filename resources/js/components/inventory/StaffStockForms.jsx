import { useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpDown,
    Banknote,
    FileText,
    Hash,
    MessageSquareWarning,
    Package,
    PackagePlus,
    Send,
    StickyNote,
    Truck,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import PremiumSelect from '../ui/PremiumSelect';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StaffStockForms({
    selectProducts = [],
    suppliers = [],
    adjustmentTypes = [],
}) {
    const { t } = usePreferences();
    const confirm = useConfirm();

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

    const directionOptions = useMemo(
        () => [
            { value: 'out', label: t('head.adj.dir_out') },
            { value: 'in', label: t('head.adj.dir_in') },
        ],
        [t]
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

    const selectedReceiveProduct = useMemo(
        () => selectProducts.find((p) => String(p.id) === String(receiveForm.data.product_id)),
        [selectProducts, receiveForm.data.product_id]
    );

    const isAuditVariance = adjForm.data.adjustment_type === 'audit_variance';

    const submitReceive = async (e) => {
        e.preventDefault();
        const details = [
            {
                label: t('staff.stock.product_label'),
                value: selectedReceiveProduct
                    ? `${selectedReceiveProduct.sku} — ${selectedReceiveProduct.name}`
                    : '-',
            },
            { label: t('staff.stock.quantity_label'), value: `+${receiveForm.data.quantity}` },
            ...(receiveForm.data.unit_cost !== ''
                ? [
                      {
                          label: t('head.led.unit_cost'),
                          value: formatCurrency(receiveForm.data.unit_cost),
                      },
                  ]
                : []),
            {
                label: t('staff.req.col_ref'),
                value: receiveForm.data.reference_number || t('staff.stock.ref_auto'),
            },
        ];

        const ok = await confirm({
            title: t('staff.stock.receive_confirm_title'),
            message: t('staff.stock.receive_confirm_msg'),
            confirmLabel: t('staff.stock.encode_btn'),
            tone: 'emerald',
            details,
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
        const sign = isAuditVariance && adjForm.data.direction === 'in' ? '+' : '-';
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
                { label: t('head.adj.delta_label'), value: `${sign}${adjForm.data.quantity}` },
            ],
        });
        if (!ok) return;
        adjForm.post('/staff/stock-in/adjustments', {
            preserveScroll: true,
            onSuccess: () => adjForm.reset('quantity', 'reason'),
        });
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 items-stretch">
            <form onSubmit={submitReceive} className="ss-card overflow-hidden flex flex-col">
                <CardHeader
                    icon={PackagePlus}
                    title={t('staff.stock.receive_title')}
                    subtitle={t('staff.stock.receive_sub')}
                    tone="emerald"
                />
                <div className="ss-card-body flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-4">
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
                            <FieldError message={receiveForm.errors.product_id} />
                        </div>
                        <div>
                            <FieldLabel icon={Truck}>{t('staff.stock.supplier_label')}</FieldLabel>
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <FieldLabel icon={Hash} required>
                                    {t('staff.stock.qty_plus')}
                                </FieldLabel>
                                <input
                                    type="number"
                                    min="1"
                                    max="100000"
                                    required
                                    placeholder={t('staff.stock.qty_placeholder')}
                                    value={receiveForm.data.quantity}
                                    onChange={(e) =>
                                        receiveForm.setData('quantity', e.target.value)
                                    }
                                    className="ss-input font-mono"
                                />
                                <FieldError message={receiveForm.errors.quantity} />
                            </div>
                            <div>
                                <FieldLabel icon={Banknote}>{t('head.led.unit_cost')}</FieldLabel>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="99999999.99"
                                    placeholder={
                                        selectedReceiveProduct?.cost_price
                                            ? String(selectedReceiveProduct.cost_price)
                                            : t('staff.stock.unit_cost_placeholder')
                                    }
                                    value={receiveForm.data.unit_cost}
                                    onChange={(e) =>
                                        receiveForm.setData('unit_cost', e.target.value)
                                    }
                                    className="ss-input font-mono"
                                />
                                {receiveForm.errors.unit_cost && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {receiveForm.errors.unit_cost}
                                    </p>
                                )}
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
                                <FieldError message={receiveForm.errors.reference_number} />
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
                                <FieldError message={receiveForm.errors.remarks} />
                            </div>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-emerald-100/80">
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
                </div>
            </form>

            <form onSubmit={submitAdjustment} className="ss-card overflow-hidden flex flex-col">
                <CardHeader
                    icon={AlertTriangle}
                    title={t('staff.stock.adj_title')}
                    subtitle={t('staff.stock.adj_sub')}
                    tone="amber"
                />
                <div className="ss-card-body flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-4">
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
                            <FieldError message={adjForm.errors.product_id} />
                        </div>

                        {isAuditVariance ? (
                            <>
                                <div>
                                    <FieldLabel icon={AlertTriangle} required>
                                        {t('staff.stock.issue_type')}
                                    </FieldLabel>
                                    <PremiumSelect
                                        required
                                        searchable={false}
                                        value={adjForm.data.adjustment_type}
                                        onChange={(val) => {
                                            adjForm.setData((prev) => ({
                                                ...prev,
                                                adjustment_type: val,
                                                direction:
                                                    val === 'audit_variance'
                                                        ? prev.direction
                                                        : 'out',
                                            }));
                                        }}
                                        options={adjustmentTypeOptions}
                                        placeholder={t('staff.stock.issue_placeholder')}
                                    />
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div>
                                        <FieldLabel icon={ArrowUpDown} required>
                                            {t('staff.stock.dir_label')}
                                        </FieldLabel>
                                        <PremiumSelect
                                            required
                                            searchable={false}
                                            value={adjForm.data.direction}
                                            onChange={(val) => adjForm.setData('direction', val)}
                                            options={directionOptions}
                                        />
                                    </div>
                                    <div>
                                        <FieldLabel icon={Hash} required>
                                            {t('staff.stock.quantity_label')}
                                        </FieldLabel>
                                        <input
                                            type="number"
                                            min="1"
                                            max="100000"
                                            required
                                            placeholder="1"
                                            value={adjForm.data.quantity}
                                            onChange={(e) =>
                                                adjForm.setData('quantity', e.target.value)
                                            }
                                            className="ss-input font-mono"
                                        />
                                        <FieldError message={adjForm.errors.quantity} />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                    <FieldLabel icon={AlertTriangle} required>
                                        {t('staff.stock.issue_type')}
                                    </FieldLabel>
                                    <PremiumSelect
                                        required
                                        searchable={false}
                                        value={adjForm.data.adjustment_type}
                                        onChange={(val) => {
                                            adjForm.setData((prev) => ({
                                                ...prev,
                                                adjustment_type: val,
                                                direction:
                                                    val === 'audit_variance'
                                                        ? prev.direction
                                                        : 'out',
                                            }));
                                        }}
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
                                        max="100000"
                                        required
                                        placeholder="1"
                                        value={adjForm.data.quantity}
                                        onChange={(e) =>
                                            adjForm.setData('quantity', e.target.value)
                                        }
                                        className="ss-input font-mono"
                                    />
                                    <FieldError message={adjForm.errors.quantity} />
                                </div>
                            </div>
                        )}

                        <div>
                            <FieldLabel
                                icon={MessageSquareWarning}
                                required
                                value={adjForm.data.reason}
                                maxLength={500}
                            >
                                {t('staff.stock.reason_label')}
                            </FieldLabel>
                            <textarea
                                rows={isAuditVariance ? 2 : 4}
                                required
                                minLength={5}
                                maxLength={500}
                                value={adjForm.data.reason}
                                onChange={(e) => adjForm.setData('reason', e.target.value)}
                                placeholder={t('staff.stock.reason_placeholder')}
                                className="ss-textarea resize-none"
                            />
                            {adjForm.errors.reason && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {adjForm.errors.reason}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="pt-3 border-t border-emerald-100/80">
                        <button
                            type="submit"
                            disabled={adjForm.processing || selectProducts.length === 0}
                            className="ss-btn bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <Send className="h-3.5 w-3.5" />
                            {t('staff.stock.adj_submit_btn')}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
