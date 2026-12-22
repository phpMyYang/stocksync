import { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { Gift, PackageCheck, RotateCcw, StickyNote } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import { TableCheckbox } from '../ui/TableUtils';
import { useConfirm } from '../ui/ConfirmationModal';

export default function CampaignReleaseCard({ campaign, student }) {
    const buildInitialQuantities = () => {
        const map = {};
        (campaign.items || []).forEach((item) => {
            map[item.product_id] = Math.min(item.remaining_qty, item.stock_quantity);
        });
        return map;
    };

    const [qtyMap, setQtyMap] = useState(buildInitialQuantities);
    const [remarks, setRemarks] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const confirm = useConfirm();

    useEffect(() => {
        setQtyMap(buildInitialQuantities());
        setRemarks('');
    }, [campaign.id, student.id, campaign.claim_status]);

    const isLocked = campaign.claim_status === 'claimed';
    const selectableItems = (campaign.items || []).filter(
        (item) => Math.min(item.remaining_qty, item.stock_quantity) > 0
    );
    const selectedItemCount = selectableItems.filter(
        (item) => Number(qtyMap[item.product_id] || 0) > 0
    ).length;
    const allItemsSelected =
        selectableItems.length > 0 && selectedItemCount === selectableItems.length;
    const someItemsSelected = selectedItemCount > 0 && !allItemsSelected;

    const toggleItemSelect = (item) => {
        const maxRelease = Math.min(item.remaining_qty, item.stock_quantity);
        if (maxRelease <= 0) return;
        setQtyMap((prev) => ({
            ...prev,
            [item.product_id]: Number(prev[item.product_id] || 0) > 0 ? 0 : maxRelease,
        }));
    };

    const toggleAllItems = () => {
        setQtyMap((prev) => {
            const next = { ...prev };
            selectableItems.forEach((item) => {
                next[item.product_id] = allItemsSelected
                    ? 0
                    : Math.min(item.remaining_qty, item.stock_quantity);
            });
            return next;
        });
    };

    const totalToRelease = Object.values(qtyMap).reduce(
        (sum, val) => sum + Math.max(0, Number(val || 0)),
        0
    );

    const submitRelease = async (e) => {
        e.preventDefault();
        if (isLocked || totalToRelease <= 0) return;

        const studentName =
            student.full_name ||
            [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ');
        const ok = await confirm({
            title: 'Confirm Free Kit Release?',
            message:
                'Selected kit items will be deducted from inventory and recorded for this student.',
            confirmLabel: 'Release & Print Slip',
            tone: 'emerald',
            details: [
                { label: 'Campaign', value: campaign.name },
                { label: 'Student', value: `${student.student_number} — ${studentName}` },
                { label: 'Total Units', value: `${totalToRelease} item(s)` },
            ],
        });
        if (!ok) return;

        setSubmitting(true);
        router.post(
            '/staff/free-supplies/release',
            {
                campaign_id: campaign.id,
                student_id: student.id,
                remarks: remarks || null,
                items: (campaign.items || []).map((item) => ({
                    product_id: item.product_id,
                    quantity: Math.max(0, Number(qtyMap[item.product_id] || 0)),
                })),
            },
            {
                preserveScroll: true,
                onFinish: () => setSubmitting(false),
            }
        );
    };

    return (
        <div className={`ss-card overflow-hidden ${isLocked ? '!border-rose-200' : ''}`}>
            <CardHeader
                icon={Gift}
                title={campaign.name}
                subtitle={campaign.description || ''}
                tone={isLocked ? 'rose' : campaign.claim_status === 'partial' ? 'amber' : 'emerald'}
                action={
                    <span
                        className={`uppercase text-xs font-bold px-3 py-1 rounded-full ${
                            isLocked
                                ? 'bg-rose-100 text-rose-700'
                                : campaign.claim_status === 'partial'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                        }`}
                    >
                        {isLocked
                            ? 'Already Claimed (Locked)'
                            : campaign.claim_status === 'partial'
                              ? 'Partially Claimed'
                              : 'Eligible — Unclaimed'}
                    </span>
                }
            />
            <div className="ss-card-body space-y-4">
                {isLocked ? (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">
                        <strong>DOUBLE-CLAIM LOCK ACTIVE:</strong> This student already received the
                        complete kit under reference{' '}
                        <strong className="font-mono">{campaign.claim_reference}</strong> on{' '}
                        <strong>{campaign.claimed_at}</strong>. Further release is blocked.
                    </div>
                ) : (
                    <form onSubmit={submitRelease} className="space-y-4">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[580px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-check">
                                            <TableCheckbox
                                                checked={allItemsSelected}
                                                indeterminate={someItemsSelected}
                                                disabled={selectableItems.length === 0}
                                                onChange={toggleAllItems}
                                                ariaLabel="Select all kit items to release"
                                            />
                                        </th>
                                        <th>Kit Item</th>
                                        <th className="text-right">Entitled</th>
                                        <th className="text-right">Claimed</th>
                                        <th className="text-right">Remaining</th>
                                        <th className="text-right">Stock</th>
                                        <th className="ss-sticky-action-th">Release Now</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(campaign.items || []).map((item) => {
                                        const maxRelease = Math.min(
                                            item.remaining_qty,
                                            item.stock_quantity
                                        );
                                        const isChecked = Number(qtyMap[item.product_id] || 0) > 0;
                                        return (
                                            <tr
                                                key={item.product_id}
                                                className={isChecked ? 'ss-row-selected' : ''}
                                            >
                                                <td className="ss-td-check">
                                                    <TableCheckbox
                                                        checked={isChecked}
                                                        disabled={maxRelease <= 0}
                                                        onChange={() => toggleItemSelect(item)}
                                                        ariaLabel={`Select ${item.name} for release`}
                                                    />
                                                </td>
                                                <td className="py-2 pr-3 font-medium text-slate-900">
                                                    {item.name}{' '}
                                                    <span className="text-[11px] text-slate-400">
                                                        ({item.unit})
                                                    </span>
                                                </td>
                                                <td className="py-2 px-2 text-right font-mono">
                                                    {item.required_qty}
                                                </td>
                                                <td className="py-2 px-2 text-right font-mono text-emerald-700">
                                                    {item.claimed_qty}
                                                </td>
                                                <td className="py-2 px-2 text-right font-mono font-bold">
                                                    {item.remaining_qty}
                                                </td>
                                                <td className="py-2 px-2 text-right font-mono">
                                                    <span
                                                        className={
                                                            item.stock_quantity < item.remaining_qty
                                                                ? 'text-rose-600 font-bold'
                                                                : 'text-slate-600'
                                                        }
                                                    >
                                                        {item.stock_quantity}
                                                    </span>
                                                </td>
                                                <td className="py-2 ss-sticky-action-td">
                                                    {item.remaining_qty === 0 ? (
                                                        <span className="text-[11px] font-semibold text-emerald-700">
                                                            Done
                                                        </span>
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={maxRelease}
                                                            placeholder="0"
                                                            value={qtyMap[item.product_id] ?? 0}
                                                            onChange={(e) =>
                                                                setQtyMap((prev) => ({
                                                                    ...prev,
                                                                    [item.product_id]:
                                                                        e.target.value,
                                                                }))
                                                            }
                                                            className="ss-input-sm w-20 text-right font-mono"
                                                        />
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pt-3 border-t border-slate-100">
                            <div className="flex-1 min-w-[220px]">
                                <FieldLabel icon={StickyNote} value={remarks} maxLength={500}>
                                    Release Remarks
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={500}
                                    value={remarks}
                                    onChange={(e) => setRemarks(e.target.value)}
                                    placeholder="e.g., Partial release — ID lace pending..."
                                    className="ss-input"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setQtyMap(buildInitialQuantities())}
                                    className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Fill Max Available
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting || totalToRelease <= 0}
                                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    <PackageCheck className="h-3.5 w-3.5" />
                                    {submitting ? 'Releasing...' : 'Confirm Release & Print Slip'}
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
