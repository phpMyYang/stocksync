import { useEffect, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import AppLayout from '../../../layouts/AppLayout';
import IssuanceSlipModal from '../../../components/requisitions/IssuanceSlipModal';
import ReleaseRequisitionModal from '../../../components/requisitions/ReleaseRequisitionModal';
import WalkInRequisitionForm from '../../../components/requisitions/WalkInRequisitionForm';
import { CheckCircle2, ClipboardCheck, FileCheck2, PackageCheck, Printer } from 'lucide-react';
import { ServerPagination } from '../../../components/ui/Pagination';
import { CardHeader } from '../../../components/ui/Card';
import { getRowOffset } from '../../../components/ui/TableUtils';
import ActionButtons from '../../../components/ui/ActionButtons';

export default function StaffRequisitionsIndex({
    canRelease = false,
    canEncode = false,
    releasable = null,
    myReleased = null,
    lastSlip = null,
    departments = [],
    officeSupplies = [],
    branding = {},
}) {
    const [releaseTarget, setReleaseTarget] = useState(null);
    const [slipTarget, setSlipTarget] = useState(lastSlip);

    const releasableRows = Array.isArray(releasable) ? releasable : releasable?.data || [];
    const releasableTotal = releasable?.total ?? releasableRows.length;
    const releasedRows = Array.isArray(myReleased) ? myReleased : myReleased?.data || [];
    const releasableOffset = getRowOffset(releasable);
    const releasedOffset = getRowOffset(myReleased);

    useEffect(() => {
        if (lastSlip) {
            setSlipTarget(lastSlip);
        }
    }, [lastSlip]);

    return (
        <AppLayout title="Department Requisition Releasing">
            <div className={slipTarget ? 'print:hidden' : ''}>
                {canEncode && (
                    <WalkInRequisitionForm
                        departments={departments}
                        officeSupplies={officeSupplies}
                    />
                )}

                {canRelease && (
                    <div className="ss-card mb-6 overflow-hidden">
                        <CardHeader
                            icon={ClipboardCheck}
                            title={`Approved Requests Ready for Pickup (${releasableTotal})`}
                            subtitle="Verify department PIN or digital signature before releasing supplies"
                            tone="emerald"
                        />
                        <div className="ss-card-body">
                            <div className="ss-table-wrap">
                                <table className="ss-table min-w-[720px]">
                                    <thead>
                                        <tr>
                                            <th className="ss-th-num">#</th>
                                            <th>Ref # / Department</th>
                                            <th>Requester</th>
                                            <th>Approved Items</th>
                                            <th>Status</th>
                                            <th className="ss-sticky-action-th">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {releasableRows.map((req, idx) => (
                                            <tr key={req.id} className="align-top">
                                                <td className="ss-td-num">
                                                    {releasableOffset + idx + 1}
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-mono font-bold text-slate-900">
                                                        {req.reference_number}
                                                    </div>
                                                    <div className="text-emerald-700 font-semibold">
                                                        {req.department?.name} (
                                                        {req.department?.code})
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <div>{req.requester_name}</div>
                                                    <div className="text-[11px] text-slate-400">
                                                        Appr by {req.reviewer?.name || 'Head'}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">
                                                    <ul className="space-y-0.5">
                                                        {(req.items || [])
                                                            .filter(
                                                                (i) => Number(i.approved_qty) > 0
                                                            )
                                                            .map((i) => (
                                                                <li key={i.id}>
                                                                    <strong>
                                                                        {i.approved_qty}
                                                                    </strong>{' '}
                                                                    {i.product?.unit_of_measure}{' '}
                                                                    {i.product?.name}
                                                                </li>
                                                            ))}
                                                    </ul>
                                                </td>
                                                <td className="py-3 px-3 uppercase font-semibold text-emerald-700">
                                                    {String(req.status).replaceAll('_', ' ')}
                                                </td>
                                                <td className="py-3 ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'release',
                                                                label: 'Verify & Release',
                                                                icon: PackageCheck,
                                                                tone: 'solidEmerald',
                                                                onClick: () =>
                                                                    setReleaseTarget(req),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                        {releasableRows.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="ss-td-empty">
                                                    <EmptyState
                                                        icon={CheckCircle2}
                                                        tone="emerald"
                                                        title="No requests waiting for pickup"
                                                        description="All Head-approved department requisitions have been released. New approvals will appear here."
                                                    />
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <ServerPagination
                            paginator={releasable}
                            pageName="releasable_page"
                            perPageParam="releasable_per_page"
                            itemLabel="requests"
                        />
                    </div>
                )}

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={FileCheck2}
                        title="My Released Issuance Slips"
                        subtitle="Completed department supply releases handled under your account"
                        tone="blue"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Reference #</th>
                                        <th>Department</th>
                                        <th>Received By</th>
                                        <th>Verified Via</th>
                                        <th className="ss-sticky-action-th">Slip</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {releasedRows.map((req, idx) => (
                                        <tr key={req.id}>
                                            <td className="ss-td-num">
                                                {releasedOffset + idx + 1}
                                            </td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {req.reference_number}
                                            </td>
                                            <td className="py-2.5 px-3">{req.department?.name}</td>
                                            <td className="py-2.5 px-3">{req.received_by_name}</td>
                                            <td className="py-2.5 px-3 uppercase font-semibold text-emerald-700">
                                                {req.pickup_verified_via}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'print',
                                                            label: 'Print Issuance Slip',
                                                            icon: Printer,
                                                            tone: 'default',
                                                            onClick: () => setSlipTarget(req),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {releasedRows.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="ss-td-empty">
                                                <EmptyState
                                                    icon={FileCheck2}
                                                    tone="blue"
                                                    title="No released issuance slips yet"
                                                    description="Completed department supply releases you process will be archived here for reprinting."
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination
                        paginator={myReleased}
                        pageName="released_page"
                        perPageParam="released_per_page"
                        itemLabel="issuance slips"
                    />
                </div>
            </div>

            <ReleaseRequisitionModal
                requisition={releaseTarget}
                onClose={() => setReleaseTarget(null)}
            />
            <IssuanceSlipModal
                slip={slipTarget}
                branding={branding}
                onClose={() => setSlipTarget(null)}
            />
        </AppLayout>
    );
}
