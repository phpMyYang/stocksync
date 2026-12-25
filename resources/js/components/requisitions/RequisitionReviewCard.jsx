import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { AlertTriangle, Check, FileText, PackageCheck, StickyNote, X } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { TableCheckbox } from '../ui/TableUtils';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function RequisitionReviewCard({ req, monthlyUsed = 0, onViewSlip }) {
    const { t } = usePreferences();
    const [qtyMap, setQtyMap] = useState(() => {
        const init = {};
        (req.items || []).forEach((i) => {
            init[i.id] = i.approved_qty !== null ? i.approved_qty : i.requested_qty;
        });
        return init;
    });
    const [remarks, setRemarks] = useState(req.review_remarks || '');
    const [markReady, setMarkReady] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [hasSubmitted, setHasSubmitted] = useState(false);
    const pageErrors = usePage().props.errors || {};
    const cardErrors = hasSubmitted ? pageErrors : {};
    const confirm = useConfirm();

    const getStatusLabel = (st) => {
        const key = `portal.status_${st}`;
        const translated = t(key);
        return translated === key ? String(st).replaceAll('_', ' ') : translated;
    };

    const getMethodLabel = (method) => {
        const key = `staff.req.method_${method}`;
        const translated = t(key);
        return translated === key ? method : translated;
    };

    const submitDecision = async (decision) => {
        const meta =
            decision === 'reject'
                ? {
                      title: t('head.req.confirm_reject_title'),
                      message: t('head.req.confirm_reject_msg'),
                      confirmLabel: t('head.pos.reject_request_btn'),
                      tone: 'rose',
                  }
                : decision === 'ready_for_pickup'
                  ? {
                        title: t('head.req.confirm_ready_title'),
                        message: t('head.req.confirm_ready_msg'),
                        confirmLabel: t('head.req.confirm_ready_btn'),
                        tone: 'emerald',
                    }
                  : {
                        title: t('head.req.confirm_approve_title'),
                        message: markReady
                            ? t('head.req.confirm_approve_ready_msg')
                            : t('head.req.confirm_approve_only_msg'),
                        confirmLabel: t('head.req.approve_btn'),
                        tone: 'emerald',
                    };

        const ok = await confirm({
            ...meta,
            details: [
                { label: t('staff.req.col_ref'), value: req.reference_number },
                { label: t('staff.req.col_dept'), value: req.department?.name || '-' },
                { label: t('staff.req.col_requester'), value: req.requester_name },
            ],
        });
        if (!ok) return;
        setHasSubmitted(true);
        setSubmitting(true);
        router.post(
            `/head/requisitions/${req.id}/review`,
            {
                decision,
                mark_ready: markReady,
                review_remarks: remarks || null,
                items: (req.items || []).map((i) => ({
                    id: i.id,
                    approved_qty: Number(qtyMap[i.id] ?? 0),
                })),
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const isPending = req.status === 'pending';
    const canMarkReady = req.status === 'approved' || req.status === 'partially_approved';
    const isReleased = req.status === 'released';
    const monthlyQuota = req.department?.monthly_quota
        ? Number(req.department.monthly_quota)
        : null;
    const estimatedRequestCost = (req.items || []).reduce((sum, i) => {
        const qty = isPending
            ? Number(qtyMap[i.id] ?? 0)
            : Number(i.approved_qty ?? i.requested_qty ?? 0);
        return sum + qty * Number(i.product?.cost_price ?? 0);
    }, 0);
    const exceedsQuota = monthlyQuota !== null && monthlyUsed + estimatedRequestCost > monthlyQuota;
    const hasStockShortage =
        isPending &&
        (req.items || []).some(
            (i) => Number(qtyMap[i.id] ?? 0) > Number(i.product?.stock_quantity ?? 0)
        );
    const lineItems = req.items || [];
    const selectedLineCount = lineItems.filter((i) => Number(qtyMap[i.id] ?? 0) > 0).length;
    const allLinesSelected = lineItems.length > 0 && selectedLineCount === lineItems.length;
    const someLinesSelected = selectedLineCount > 0 && !allLinesSelected;

    const toggleLineItem = (item) => {
        setQtyMap((prev) => ({
            ...prev,
            [item.id]: Number(prev[item.id] ?? 0) > 0 ? 0 : item.requested_qty,
        }));
    };

    const toggleAllLines = () => {
        setQtyMap((prev) => {
            const next = { ...prev };
            lineItems.forEach((item) => {
                next[item.id] = allLinesSelected ? 0 : item.requested_qty;
            });
            return next;
        });
    };

    return (
        <div className="ss-card p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-slate-900">
                            {req.reference_number}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                            {req.department?.code} — {req.department?.name}
                        </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                        {t('head.req.requester_prefix')} <strong>{req.requester_name}</strong>
                        {req.encoder
                            ? t('head.req.walkin_by', { name: req.encoder.name })
                            : t('head.req.public_portal')}
                    </p>
                    {req.purpose && (
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t('head.req.purpose_prefix')} {req.purpose}
                        </p>
                    )}
                </div>

                <div className="text-right shrink-0">
                    <span className="uppercase text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {getStatusLabel(req.status)}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1">
                        {formatDateTime(req.created_at)}
                    </p>
                </div>
            </div>

            {(monthlyQuota !== null || hasStockShortage || isReleased) && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        {monthlyQuota !== null && (
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
                                    exceedsQuota
                                        ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                        : 'bg-blue-50 text-blue-800 border border-blue-200'
                                }`}
                            >
                                {exceedsQuota && <AlertTriangle className="h-3.5 w-3.5" />}
                                Monthly Quota: {formatCurrency(monthlyUsed)} /{' '}
                                {formatCurrency(monthlyQuota)}
                                {isPending && estimatedRequestCost > 0
                                    ? ` (+${formatCurrency(estimatedRequestCost)} est.)`
                                    : ''}
                            </span>
                        )}
                        {hasStockShortage && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-1 font-semibold">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Approved quantity exceeds current on-hand stock on one or more items
                            </span>
                        )}
                    </div>
                    {isReleased && onViewSlip && (
                        <button
                            type="button"
                            onClick={() => onViewSlip(req)}
                            className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                        >
                            <FileText className="h-3.5 w-3.5" />
                            View / Print Issuance Slip
                        </button>
                    )}
                </div>
            )}

            <div className="ss-table-wrap">
                <table className="ss-table min-w-[580px]">
                    <thead>
                        <tr>
                            {isPending ? (
                                <th className="ss-th-check">
                                    <TableCheckbox
                                        checked={allLinesSelected}
                                        indeterminate={someLinesSelected}
                                        disabled={lineItems.length === 0}
                                        onChange={toggleAllLines}
                                        ariaLabel={t('head.req.select_all_aria')}
                                    />
                                </th>
                            ) : (
                                <th className="ss-th-num">#</th>
                            )}
                            <th>{t('staff.req.supply_label')}</th>
                            <th className="text-right">{t('head.req.col_onhand')}</th>
                            <th className="text-right">{t('portal.tracker_col_req')}</th>
                            <th className="text-right">{t('head.req.col_approved_qty')}</th>
                            <th className="text-right">{t('portal.tracker_col_rel')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lineItems.map((item, idx) => {
                            const isChecked = Number(qtyMap[item.id] ?? 0) > 0;
                            return (
                                <tr
                                    key={item.id}
                                    className={isPending && isChecked ? 'ss-row-selected' : ''}
                                >
                                    {isPending ? (
                                        <td className="ss-td-check">
                                            <TableCheckbox
                                                checked={isChecked}
                                                onChange={() => toggleLineItem(item)}
                                                ariaLabel={t('head.req.approve_item_aria', {
                                                    name: item.product?.name || 'item',
                                                })}
                                            />
                                        </td>
                                    ) : (
                                        <td className="ss-td-num">{idx + 1}</td>
                                    )}
                                    <td className="py-2 pr-3 font-medium text-slate-900">
                                        {item.product?.name}{' '}
                                        <span className="text-[11px] text-slate-400">
                                            ({item.product?.unit_of_measure})
                                        </span>
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono text-slate-600">
                                        {item.product?.stock_quantity ?? 0}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono">
                                        {item.requested_qty}
                                    </td>
                                    <td className="py-2 px-3 text-right">
                                        {isPending ? (
                                            <input
                                                type="number"
                                                min="0"
                                                max={item.requested_qty}
                                                placeholder="0"
                                                value={qtyMap[item.id] ?? 0}
                                                onChange={(e) =>
                                                    setQtyMap((prev) => ({
                                                        ...prev,
                                                        [item.id]: e.target.value,
                                                    }))
                                                }
                                                className="ss-input-sm w-20 text-right font-mono"
                                            />
                                        ) : (
                                            <span className="font-mono font-semibold">
                                                {item.approved_qty ?? 0}
                                            </span>
                                        )}
                                    </td>
                                    <td className="text-right font-mono font-bold text-emerald-700">
                                        {item.released_qty}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {isPending && (
                <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-end justify-between gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1">
                        <div className="flex-1 min-w-[200px]">
                            <FieldLabel icon={StickyNote} value={remarks} maxLength={500}>
                                {t('head.req.remarks_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={500}
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder={t('head.req.remarks_placeholder')}
                                className="ss-input"
                            />
                            <FieldError message={cardErrors.review_remarks || cardErrors.items} />
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer pb-2.5 shrink-0">
                            <input
                                type="checkbox"
                                checked={markReady}
                                onChange={(e) => setMarkReady(e.target.checked)}
                                className="rounded border-slate-300 text-emerald-600"
                            />
                            {t('head.req.ready_immediate')}
                        </label>
                    </div>
                    <div className="flex gap-2 shrink-0">
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={() => submitDecision('approve')}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <Check className="h-3.5 w-3.5" />
                            {t('head.req.approve_btn')}
                        </button>
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={() => submitDecision('reject')}
                            className="ss-btn border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('head.adj.reject_short')}
                        </button>
                    </div>
                </div>
            )}

            {canMarkReady && (
                <div className="pt-2 flex justify-end">
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={() => submitDecision('ready_for_pickup')}
                        className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <PackageCheck className="h-3.5 w-3.5" />
                        {t('head.req.mark_ready_btn')}
                    </button>
                </div>
            )}

            {req.status === 'released' && (
                <p className="text-[11px] text-slate-500 pt-1">
                    {t('head.req.released_summary', {
                        releaser: req.releaser?.name || '-',
                        receiver: req.received_by_name || '-',
                        method: getMethodLabel(req.pickup_verified_via),
                        date: formatDateTime(req.released_at),
                    })}
                </p>
            )}
        </div>
    );
}
