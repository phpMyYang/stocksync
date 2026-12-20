import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { AlertTriangle, ArrowUpDown, Hash, MessageSquareWarning, Package } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel, { CharCounter } from '../../../components/ui/FieldLabel';

export default function AdjustmentsIndex({
    adjustments,
    products = [],
    adjustmentTypes = [],
    selectedStatus = 'all',
}) {
    const [reviewRemarks, setReviewRemarks] = useState({});
    const form = useForm({
        product_id: '',
        adjustment_type: '',
        direction: 'out',
        quantity: '1',
        reason: '',
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/head/inventory/adjustments', {
            preserveScroll: true,
            onSuccess: () => form.reset('quantity', 'reason'),
        });
    };

    const review = (id, decision) => {
        router.post(
            `/head/inventory/adjustments/${id}/review`,
            { decision, review_remarks: reviewRemarks[id] || '' },
            { preserveScroll: true }
        );
    };

    const rows = adjustments?.data || [];

    return (
        <AppLayout title="Stock Adjustments & Approval Queue">
            <form
                onSubmit={submit}
                className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 space-y-3"
            >
                <h2 className="text-base font-bold text-slate-900">Submit Stock Adjustment</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="lg:col-span-2">
                        <FieldLabel icon={Package} required>
                            Product
                        </FieldLabel>
                        <select
                            required
                            value={form.data.product_id}
                            onChange={(e) => form.setData('product_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="" disabled>
                                Select product...
                            </option>
                            {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.sku} — {p.name} (Stock: {p.stock_quantity})
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <FieldLabel icon={AlertTriangle} required>
                            Type
                        </FieldLabel>
                        <select
                            required
                            value={form.data.adjustment_type}
                            onChange={(e) => form.setData('adjustment_type', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="" disabled>
                                Select adjustment type...
                            </option>
                            {adjustmentTypes.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    {form.data.adjustment_type === 'audit_variance' && (
                        <div>
                            <FieldLabel icon={ArrowUpDown} required>
                                Direction
                            </FieldLabel>
                            <select
                                required
                                value={form.data.direction}
                                onChange={(e) => form.setData('direction', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                            >
                                <option value="" disabled>
                                    Select direction...
                                </option>
                                <option value="out">Deduct (-)</option>
                                <option value="in">Add (+)</option>
                            </select>
                        </div>
                    )}
                    <div>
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
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-3">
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
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={form.processing || products.length === 0}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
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
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                            selectedStatus === st
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-emerald-100 text-slate-700'
                        }`}
                    >
                        {st}
                    </button>
                ))}
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 uppercase text-slate-500">
                                <th className="py-2 pr-3">Ref / Product</th>
                                <th className="py-2 px-3">Type &amp; Delta</th>
                                <th className="py-2 px-3">Reason &amp; Requester</th>
                                <th className="py-2 px-3">Status</th>
                                <th className="py-2 pl-3 text-right">Head Review</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((adj) => (
                                <tr key={adj.id} className="border-t border-slate-100 align-top">
                                    <td className="py-3 pr-3">
                                        <div className="font-mono font-semibold text-slate-900">
                                            {adj.reference_number}
                                        </div>
                                        <div className="text-slate-700">{adj.product?.name}</div>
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
                                        <div>{adj.reason}</div>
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
                                    <td className="py-3 pl-3 text-right">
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
                                                        className="w-44 rounded border border-slate-300 px-2 py-1 text-xs"
                                                    />
                                                </div>
                                                <div className="space-x-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => review(adj.id, 'approve')}
                                                        className="rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 cursor-pointer"
                                                    >
                                                        Approve
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => review(adj.id, 'reject')}
                                                        className="rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold px-2.5 py-1 cursor-pointer"
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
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
                                    <td
                                        colSpan={5}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        No adjustment requests found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <ServerPagination paginator={adjustments} itemLabel="adjustments" />
            </div>
        </AppLayout>
    );
}
