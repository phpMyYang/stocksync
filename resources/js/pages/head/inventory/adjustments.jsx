import { useMemo, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpDown,
    Check,
    Filter,
    Hash,
    MessageSquareWarning,
    Package,
    RotateCcw,
    Send,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel, { CharCounter } from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

const DIRECTION_OPTIONS = [
    { value: 'out', label: 'Deduct (-)' },
    { value: 'in', label: 'Add (+)' },
];

export default function AdjustmentsIndex({
    adjustments,
    products = [],
    adjustmentTypes = [],
    selectedStatus = 'all',
}) {
    const [reviewRemarks, setReviewRemarks] = useState({});
    const confirm = useConfirm();
    const form = useForm({
        product_id: '',
        adjustment_type: '',
        direction: 'out',
        quantity: '1',
        reason: '',
    });

    const productOptions = useMemo(
        () =>
            products.map((p) => ({
                value: p.id,
                label: p.name,
                sublabel: `SKU: ${p.sku}`,
                badge: `Stock: ${p.stock_quantity}`,
                keywords: p.sku,
            })),
        [products]
    );

    const typeOptions = useMemo(
        () => adjustmentTypes.map((t) => ({ value: t.value, label: t.label })),
        [adjustmentTypes]
    );

    const isAuditVariance = form.data.adjustment_type === 'audit_variance';

    const submit = async (e) => {
        e.preventDefault();
        const prod = products.find((p) => String(p.id) === String(form.data.product_id));
        const sign = isAuditVariance && form.data.direction === 'in' ? '+' : '-';
        const ok = await confirm({
            title: 'Submit Stock Adjustment?',
            message: 'Confirm the stock adjustment details before recording.',
            confirmLabel: 'Submit Adjustment',
            tone: 'amber',
            details: [
                { label: 'Product', value: prod ? `${prod.sku} — ${prod.name}` : '-' },
                { label: 'Type', value: form.data.adjustment_type },
                { label: 'Delta', value: `${sign}${form.data.quantity}` },
            ],
        });
        if (!ok) return;
        form.post('/head/inventory/adjustments', {
            preserveScroll: true,
            onSuccess: () => form.reset('quantity', 'reason'),
        });
    };

    const review = async (id, decision) => {
        const adj = rows.find((r) => r.id === id);
        const isApprove = decision === 'approve';
        const ok = await confirm({
            title: isApprove ? 'Approve Stock Adjustment?' : 'Reject Stock Adjustment?',
            message: isApprove
                ? 'Approving will immediately update inventory stock levels and post a ledger entry.'
                : 'Rejecting will close this request without changing inventory stock.',
            confirmLabel: isApprove ? 'Approve' : 'Reject',
            tone: isApprove ? 'emerald' : 'rose',
            details: [
                { label: 'Reference', value: adj?.reference_number || '-' },
                { label: 'Product', value: adj?.product?.name || '-' },
                {
                    label: 'Delta',
                    value: adj ? `${adj.quantity_delta > 0 ? '+' : ''}${adj.quantity_delta}` : '-',
                },
            ],
        });
        if (!ok) return;
        router.post(
            `/head/inventory/adjustments/${id}/review`,
            { decision, review_remarks: reviewRemarks[id] || '' },
            { preserveScroll: true }
        );
    };

    const rows = adjustments?.data || [];
    const rowOffset = getRowOffset(adjustments);

    return (
        <AppLayout title="Stock Adjustments & Approval Queue">
            <form onSubmit={submit} className="ss-card p-5 mb-6 space-y-4">
                <CardHeader
                    icon={SlidersHorizontal}
                    title="Submit Stock Adjustment"
                    tone="amber"
                    bordered={false}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
                    <div
                        className={
                            isAuditVariance
                                ? 'sm:col-span-2 lg:col-span-5'
                                : 'sm:col-span-2 lg:col-span-6'
                        }
                    >
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={form.data.product_id}
                            onChange={(val) => form.setData('product_id', val)}
                            options={productOptions}
                            placeholder="Select product..."
                            searchPlaceholder="Search product name or SKU..."
                        />
                    </div>
                    <div className={isAuditVariance ? 'lg:col-span-3' : 'lg:col-span-4'}>
                        <FieldLabel icon={AlertTriangle} required>
                            Type
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable={false}
                            value={form.data.adjustment_type}
                            onChange={(val) => form.setData('adjustment_type', val)}
                            options={typeOptions}
                            placeholder="Select adjustment type..."
                        />
                    </div>
                    {isAuditVariance && (
                        <div className="lg:col-span-2">
                            <FieldLabel icon={ArrowUpDown} required>
                                Direction
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable={false}
                                value={form.data.direction}
                                onChange={(val) => form.setData('direction', val)}
                                options={DIRECTION_OPTIONS}
                                placeholder="Select direction..."
                            />
                        </div>
                    )}
                    <div className="lg:col-span-2">
                        <FieldLabel icon={Hash} required>
                            Quantity
                        </FieldLabel>
                        <input
                            type="number"
                            min="1"
                            required
                            placeholder="1"
                            value={form.data.quantity}
                            onChange={(e) => form.setData('quantity', e.target.value)}
                            className="ss-input font-mono"
                        />
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1 min-w-[240px]">
                        <FieldLabel
                            icon={MessageSquareWarning}
                            required
                            value={form.data.reason}
                            maxLength={500}
                        >
                            Adjustment Reason
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            minLength={5}
                            maxLength={500}
                            value={form.data.reason}
                            onChange={(e) => form.setData('reason', e.target.value)}
                            placeholder="Mandatory reason (e.g., Damaged packaging during storage inspection)..."
                            className="ss-input"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={form.processing || products.length === 0}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                    >
                        <Send className="h-3.5 w-3.5" />
                        Submit Adjustment
                    </button>
                </div>
                {form.errors.reason && (
                    <p className="text-xs text-rose-600">{form.errors.reason}</p>
                )}
            </form>

            <div className="flex flex-wrap gap-2 mb-4">
                {['all', 'pending', 'approved', 'rejected'].map((st) => (
                    <button
                        key={st}
                        type="button"
                        onClick={() =>
                            router.get(
                                '/head/inventory/adjustments',
                                st === 'all' ? {} : { status: st },
                                {
                                    preserveState: true,
                                    replace: true,
                                }
                            )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase cursor-pointer ${
                            selectedStatus === st
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-emerald-100 text-slate-700'
                        }`}
                    >
                        <Filter className="h-3 w-3" />
                        {st}
                    </button>
                ))}
            </div>

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[800px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>Ref / Product</th>
                                    <th>Type &amp; Delta</th>
                                    <th>Reason &amp; Requester</th>
                                    <th>Status</th>
                                    <th className="ss-sticky-action-th">Head Review</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((adj, idx) => (
                                    <tr key={adj.id} className="align-top">
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                        <td className="py-3 pr-3">
                                            <div className="font-mono font-semibold text-slate-900">
                                                {adj.reference_number}
                                            </div>
                                            <div className="text-slate-700">
                                                {adj.product?.name}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="uppercase font-semibold text-slate-700">
                                                {String(adj.adjustment_type).replaceAll('_', ' ')}
                                            </div>
                                            <div
                                                className={`font-mono font-bold ${
                                                    adj.quantity_delta > 0
                                                        ? 'text-emerald-700'
                                                        : 'text-rose-700'
                                                }`}
                                            >
                                                {adj.quantity_delta > 0
                                                    ? `+${adj.quantity_delta}`
                                                    : adj.quantity_delta}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 text-slate-700">
                                            <div title={adj.reason} className="ss-cell-clamp">
                                                {adj.reason}
                                            </div>
                                            <div className="text-[11px] text-slate-400 mt-0.5">
                                                By {adj.requester?.name} ({adj.requester?.role})
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <span
                                                className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                    adj.status === 'approved'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : adj.status === 'rejected'
                                                          ? 'bg-rose-100 text-rose-700'
                                                          : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {adj.status}
                                            </span>
                                            {adj.reviewer && (
                                                <div className="text-[11px] text-slate-400 mt-0.5">
                                                    {adj.reviewer.name}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3 ss-sticky-action-td">
                                            {adj.status === 'pending' ? (
                                                <div className="flex flex-col items-end gap-1.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <CharCounter
                                                            value={reviewRemarks[adj.id] || ''}
                                                            maxLength={500}
                                                        />
                                                        <input
                                                            type="text"
                                                            maxLength={500}
                                                            placeholder="Review remarks..."
                                                            value={reviewRemarks[adj.id] || ''}
                                                            onChange={(e) =>
                                                                setReviewRemarks((prev) => ({
                                                                    ...prev,
                                                                    [adj.id]: e.target.value,
                                                                }))
                                                            }
                                                            className="ss-input-sm w-44"
                                                        />
                                                    </div>
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'approve',
                                                                label: 'Approve Adjustment',
                                                                icon: Check,
                                                                tone: 'solidEmerald',
                                                                onClick: () =>
                                                                    review(adj.id, 'approve'),
                                                            },
                                                            {
                                                                key: 'reject',
                                                                label: 'Reject Adjustment',
                                                                icon: X,
                                                                tone: 'rose',
                                                                onClick: () =>
                                                                    review(adj.id, 'reject'),
                                                            },
                                                        ]}
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-slate-400">
                                                    {adj.review_remarks || 'Reviewed'}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="ss-td-empty">
                                            <EmptyState
                                                icon={SlidersHorizontal}
                                                tone="amber"
                                                title={
                                                    selectedStatus !== 'all'
                                                        ? `No ${selectedStatus} adjustment requests`
                                                        : 'No adjustment requests yet'
                                                }
                                                description={
                                                    selectedStatus !== 'all'
                                                        ? 'Switch back to All statuses to inspect every logged stock correction.'
                                                        : 'Submitted audit variances and staff damage or missing item reports will appear here.'
                                                }
                                                action={
                                                    selectedStatus !== 'all'
                                                        ? {
                                                              label: 'Show All Statuses',
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () =>
                                                                  router.get(
                                                                      '/head/inventory/adjustments',
                                                                      {},
                                                                      {
                                                                          preserveState: true,
                                                                          replace: true,
                                                                      }
                                                                  ),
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
                <ServerPagination paginator={adjustments} itemLabel="adjustments" />
            </div>
        </AppLayout>
    );
}
