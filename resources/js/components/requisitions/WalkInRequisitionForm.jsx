import { useMemo, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    Building2,
    ClipboardPlus,
    FileText,
    Hash,
    Package,
    Plus,
    Send,
    Trash2,
    User,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import PremiumSelect from '../ui/PremiumSelect';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function WalkInRequisitionForm({ departments = [], officeSupplies = [] }) {
    const { t } = usePreferences();
    const pageErrors = usePage().props.errors || {};
    const [departmentId, setDepartmentId] = useState('');
    const [requesterName, setRequesterName] = useState('');
    const [purpose, setPurpose] = useState('');
    const [selectedProductId, setSelectedProductId] = useState('');
    const [qty, setQty] = useState('1');
    const [items, setItems] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const confirm = useConfirm();

    const departmentOptions = useMemo(
        () =>
            departments.map((d) => ({
                value: d.id,
                label: d.name,
                badge: d.code,
                keywords: d.code,
            })),
        [departments]
    );

    const supplyOptions = useMemo(
        () =>
            officeSupplies.map((p) => ({
                value: p.id,
                label: p.name,
                sublabel: `SKU: ${p.sku}`,
                badge: `${p.stock_quantity} ${p.unit_of_measure}`,
                keywords: `${p.sku} ${p.unit_of_measure}`,
            })),
        [officeSupplies]
    );

    const addItem = () => {
        if (!selectedProductId || Number(qty) < 1) return;
        const prod = officeSupplies.find((p) => p.id === selectedProductId);
        if (!prod) return;

        setItems((prev) => {
            const exists = prev.find((i) => i.product_id === prod.id);
            if (exists) {
                return prev.map((i) =>
                    i.product_id === prod.id ? { ...i, quantity: i.quantity + Number(qty) } : i
                );
            }
            return [
                ...prev,
                {
                    product_id: prod.id,
                    name: prod.name,
                    unit: prod.unit_of_measure,
                    quantity: Number(qty),
                },
            ];
        });
        setQty('1');
    };

    const removeItem = (productId) => {
        setItems((prev) => prev.filter((i) => i.product_id !== productId));
    };

    const submit = async (e) => {
        e.preventDefault();
        if (!departmentId || !requesterName.trim() || items.length === 0) return;
        const dept = departments.find((d) => String(d.id) === String(departmentId));
        const totalQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
        const ok = await confirm({
            title: t('staff.req.walkin_confirm_title'),
            message: t('staff.req.walkin_confirm_msg'),
            confirmLabel: t('staff.req.walkin_confirm_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('staff.req.col_dept'),
                    value: dept ? `${dept.code} — ${dept.name}` : '-',
                },
                { label: t('staff.req.col_requester'), value: requesterName },
                {
                    label: t('portal.confirm_items'),
                    value: t('portal.confirm_items_val', { lines: items.length, units: totalQty }),
                },
            ],
        });
        if (!ok) return;
        setSubmitting(true);

        router.post(
            '/staff/requisitions/walk-in',
            {
                department_id: departmentId,
                requester_name: requesterName,
                purpose: purpose || null,
                items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setDepartmentId('');
                    setSelectedProductId('');
                    setRequesterName('');
                    setPurpose('');
                    setItems([]);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <form onSubmit={submit} className="ss-card mb-6 overflow-hidden">
            <CardHeader
                icon={ClipboardPlus}
                title={t('staff.req.walkin_title')}
                subtitle={t('staff.req.walkin_sub')}
                tone="emerald"
            />
            <div className="ss-card-body space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                        <FieldLabel icon={Building2} required>
                            {t('staff.req.col_dept')}
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={departmentId}
                            onChange={setDepartmentId}
                            options={departmentOptions}
                            placeholder={t('staff.req.dept_placeholder')}
                            searchPlaceholder={t('staff.req.dept_search')}
                        />
                        <FieldError message={pageErrors.department_id} />
                    </div>
                    <div>
                        <FieldLabel icon={User} required value={requesterName} maxLength={150}>
                            {t('staff.req.requester_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={150}
                            value={requesterName}
                            onChange={(e) => setRequesterName(e.target.value)}
                            placeholder={t('staff.req.requester_placeholder')}
                            className="ss-input"
                        />
                        <FieldError message={pageErrors.requester_name} />
                    </div>
                    <div>
                        <FieldLabel icon={FileText} value={purpose} maxLength={500}>
                            {t('staff.req.purpose_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={500}
                            value={purpose}
                            onChange={(e) => setPurpose(e.target.value)}
                            placeholder={t('staff.req.purpose_placeholder')}
                            className="ss-input"
                        />
                        <FieldError message={pageErrors.purpose} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-7">
                        <FieldLabel icon={Package} required>
                            {t('staff.req.supply_label')}
                        </FieldLabel>
                        <PremiumSelect
                            searchable
                            value={selectedProductId}
                            onChange={setSelectedProductId}
                            options={supplyOptions}
                            placeholder={t('staff.req.supply_placeholder')}
                            searchPlaceholder={t('staff.req.supply_search')}
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <FieldLabel icon={Hash} required>
                            {t('staff.req.qty_short')}
                        </FieldLabel>
                        <input
                            type="number"
                            min="1"
                            max="500"
                            placeholder="1"
                            value={qty}
                            onChange={(e) => setQty(e.target.value)}
                            className="ss-input font-mono"
                        />
                    </div>
                    <div className="sm:col-span-3">
                        <button
                            type="button"
                            disabled={!selectedProductId}
                            onClick={addItem}
                            className="ss-btn w-full border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {t('staff.req.add_item')}
                        </button>
                    </div>
                </div>

                {items.length > 0 && (
                    <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                        {items.map((i) => (
                            <div
                                key={i.product_id}
                                className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                            >
                                <span>
                                    <strong>{i.name}</strong> — {i.quantity} {i.unit}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => removeItem(i.product_id)}
                                    title={t('staff.req.remove_item')}
                                    aria-label={`${t('staff.req.remove_item')}: ${i.name}`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer shrink-0"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <FieldError message={pageErrors.items} />

                <button
                    type="submit"
                    disabled={submitting || items.length === 0 || departments.length === 0}
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? t('staff.req.submitting') : t('staff.req.walkin_submit')}
                </button>
            </div>
        </form>
    );
}
