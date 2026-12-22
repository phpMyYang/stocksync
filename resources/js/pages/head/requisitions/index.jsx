import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import {
    Building2,
    Check,
    CheckCircle2,
    ClipboardList,
    Clock,
    Filter,
    PackageCheck,
    RotateCcw,
    Search,
    StickyNote,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { TableCheckbox } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import { KpiCard } from '../../../components/ui/Card';
import { formatCompactNumber, formatNumber } from '../../../lib/format';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

const STATUS_OPTIONS = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'partially_approved', label: 'Partially Approved' },
    { value: 'ready_for_pickup', label: 'Ready for Pickup' },
    { value: 'released', label: 'Released' },
    { value: 'rejected', label: 'Rejected' },
];

function RequisitionReviewCard({ req }) {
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
    const confirm = useConfirm();

    const submitDecision = async (decision) => {
        const meta =
            decision === 'reject'
                ? {
                      title: 'Reject Department Requisition?',
                      message: 'This requisition will be marked Rejected and cannot be released.',
                      confirmLabel: 'Reject Request',
                      tone: 'rose',
                  }
                : decision === 'ready_for_pickup'
                  ? {
                        title: 'Mark Requisition Ready for Pickup?',
                        message:
                            'Staff will be able to verify pickup and release approved supplies.',
                        confirmLabel: 'Mark Ready',
                        tone: 'emerald',
                    }
                  : {
                        title: 'Approve Department Requisition?',
                        message: markReady
                            ? 'Approved quantities will be finalized and immediately marked Ready for Pickup.'
                            : 'Approved quantities will be saved as Approved.',
                        confirmLabel: 'Approve Request',
                        tone: 'emerald',
                    };

        const ok = await confirm({
            ...meta,
            details: [
                { label: 'Reference #', value: req.reference_number },
                { label: 'Department', value: req.department?.name || '-' },
                { label: 'Requester', value: req.requester_name },
            ],
        });
        if (!ok) return;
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
                <div>
                    <div className="flex items-center gap-2">
                        <span className="font-mono font-extrabold text-sm text-slate-900">
                            {req.reference_number}
                        </span>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                            {req.department?.code} — {req.department?.name}
                        </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                        Requester: <strong>{req.requester_name}</strong>
                        {req.encoder
                            ? ` (Walk-in encoded by ${req.encoder.name})`
                            : ' (Public Department Portal)'}
                    </p>
                    {req.purpose && (
                        <p className="text-xs text-slate-500 mt-0.5">Purpose: {req.purpose}</p>
                    )}
                </div>

                <div className="text-right">
                    <span className="uppercase text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {String(req.status).replaceAll('_', ' ')}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1">
                        {String(req.created_at).replace('T', ' ').slice(0, 16)}
                    </p>
                </div>
            </div>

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
                                        ariaLabel="Select all requested supplies"
                                    />
                                </th>
                            ) : (
                                <th className="ss-th-num">#</th>
                            )}
                            <th>Office Supply</th>
                            <th className="text-right">On-Hand</th>
                            <th className="text-right">Requested</th>
                            <th className="text-right">Approved Qty</th>
                            <th className="text-right">Released</th>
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
                                                ariaLabel={`Approve ${item.product?.name || 'item'}`}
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
                                Review Remarks
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={500}
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                placeholder="Approval or rejection remarks..."
                                className="ss-input"
                            />
                        </div>
                        <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer pb-2.5 shrink-0">
                            <input
                                type="checkbox"
                                checked={markReady}
                                onChange={(e) => setMarkReady(e.target.checked)}
                                className="rounded border-slate-300 text-emerald-600"
                            />
                            Ready for Pickup immediately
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
                            Approve Request
                        </button>
                        <button
                            type="button"
                            disabled={submitting}
                            onClick={() => submitDecision('reject')}
                            className="ss-btn border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                            <X className="h-3.5 w-3.5" />
                            Reject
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
                        Mark Ready for Pickup
                    </button>
                </div>
            )}

            {req.status === 'released' && (
                <p className="text-[11px] text-slate-500 pt-1">
                    Released by <strong>{req.releaser?.name}</strong> to{' '}
                    <strong>{req.received_by_name}</strong> ({req.pickup_verified_via}) on{' '}
                    {String(req.released_at || '')
                        .replace('T', ' ')
                        .slice(0, 16)}
                    .
                </p>
            )}
        </div>
    );
}

export default function HeadRequisitionsIndex({
    requisitions,
    departments = [],
    filters = {},
    stats = {},
}) {
    const [status, setStatus] = useState(filters.status || 'all');
    const [departmentId, setDepartmentId] = useState(filters.department_id || '');
    const [search, setSearch] = useState(filters.search || '');
    const firstRender = useRef(true);

    const departmentFilterOptions = useMemo(
        () => [
            { value: '', label: 'All Departments' },
            ...departments.map((d) => ({
                value: d.id,
                label: d.name,
                badge: d.code,
                keywords: d.code,
            })),
        ],
        [departments]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const t = setTimeout(() => {
            router.get(
                '/head/requisitions',
                {
                    status: status !== 'all' ? status : undefined,
                    department_id: departmentId || undefined,
                    search: search || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(t);
    }, [status, departmentId, search]);

    const rows = requisitions?.data || [];

    return (
        <AppLayout title="Department Requisition Approval Queue">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <KpiCard
                    icon={Clock}
                    tone="amber"
                    label="Pending Review"
                    value={formatCompactNumber(stats.pending)}
                    fullValue={formatNumber(stats.pending)}
                    subtitle="Awaiting Head approval"
                />
                <KpiCard
                    icon={PackageCheck}
                    tone="emerald"
                    label="Approved / Ready for Pickup"
                    value={formatCompactNumber(stats.ready)}
                    fullValue={formatNumber(stats.ready)}
                    subtitle="Queued for staff release"
                />
                <KpiCard
                    icon={CheckCircle2}
                    tone="blue"
                    label="Released Today"
                    value={formatCompactNumber(stats.released_today)}
                    fullValue={formatNumber(stats.released_today)}
                    subtitle="Completed department pickups"
                />
            </div>

            <div className="ss-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                    <FieldLabel icon={Filter}>Status Filter</FieldLabel>
                    <PremiumSelect
                        searchable={false}
                        value={status}
                        onChange={(val) => setStatus(val || 'all')}
                        options={STATUS_OPTIONS}
                        placeholder="All Statuses"
                    />
                </div>
                <div>
                    <FieldLabel icon={Building2}>Department Filter</FieldLabel>
                    <PremiumSelect
                        searchable
                        clearable
                        value={departmentId}
                        onChange={setDepartmentId}
                        options={departmentFilterOptions}
                        placeholder="All Departments"
                        searchPlaceholder="Search department or code..."
                    />
                </div>
                <div>
                    <FieldLabel icon={Search}>Search Requisitions</FieldLabel>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search Ref #, requester, or purpose..."
                        className="ss-input"
                    />
                </div>
            </div>

            <div className="space-y-4">
                {rows.map((req) => (
                    <RequisitionReviewCard key={req.id} req={req} />
                ))}
                {rows.length === 0 && (
                    <div className="ss-card p-6">
                        <EmptyState
                            icon={ClipboardList}
                            tone="amber"
                            title={
                                status !== 'all' || departmentId || search
                                    ? 'No matching requisitions found'
                                    : 'No department requisitions yet'
                            }
                            description={
                                status !== 'all' || departmentId || search
                                    ? 'Adjust or reset your status, department, or reference search filters to see other requests.'
                                    : 'Department supply requests submitted via the portal or walk-in counter will queue here.'
                            }
                            action={
                                status !== 'all' || departmentId || search
                                    ? {
                                          label: 'Reset Filters',
                                          icon: RotateCcw,
                                          variant: 'outline',
                                          onClick: () => {
                                              setStatus('all');
                                              setDepartmentId('');
                                              setSearch('');
                                          },
                                      }
                                    : null
                            }
                        />
                    </div>
                )}
            </div>

            <div className="mt-5 ss-card overflow-hidden">
                <ServerPagination paginator={requisitions} itemLabel="requisitions" />
            </div>
        </AppLayout>
    );
}
