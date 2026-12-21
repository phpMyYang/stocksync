import { useEffect, useState } from 'react';
import AppLayout from '../../../layouts/AppLayout';
import IssuanceSlipModal from '../../../components/requisitions/IssuanceSlipModal';
import ReleaseRequisitionModal from '../../../components/requisitions/ReleaseRequisitionModal';
import WalkInRequisitionForm from '../../../components/requisitions/WalkInRequisitionForm';
import { PackageCheck, Printer } from 'lucide-react';
import { ServerPagination } from '../../../components/ui/Pagination';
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
                    <div className="rounded-xl bg-white border border-emerald-100 mb-6 overflow-hidden">
                        <div className="p-5 overflow-x-auto">
                            <h2 className="text-base font-bold text-slate-900 mb-3">
                                Approved Requests Ready for Pickup ({releasableTotal})
                            </h2>
                            <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                                <thead>
                                    <tr className="border-b border-slate-200 uppercase text-slate-500">
                                        <th className="py-2 pr-3">Ref # / Department</th>
                                        <th className="py-2 px-3">Requester</th>
                                        <th className="py-2 px-3">Approved Items</th>
                                        <th className="py-2 px-3">Status</th>
                                        <th className="py-2 ss-sticky-action-th">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {releasableRows.map((req) => (
                                        <tr
                                            key={req.id}
                                            className="border-t border-slate-100 align-top"
                                        >
                                            <td className="py-3 pr-3">
                                                <div className="font-mono font-bold text-slate-900">
                                                    {req.reference_number}
                                                </div>
                                                <div className="text-emerald-700 font-semibold">
                                                    {req.department?.name} ({req.department?.code})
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
                                                        .filter((i) => Number(i.approved_qty) > 0)
                                                        .map((i) => (
                                                            <li key={i.id}>
                                                                <strong>{i.approved_qty}</strong>{' '}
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
                                                            onClick: () => setReleaseTarget(req),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {releasableRows.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="py-6 text-center text-sm text-slate-500"
                                            >
                                                No Head-approved requests waiting for pickup.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <ServerPagination
                            paginator={releasable}
                            pageName="releasable_page"
                            perPageParam="releasable_per_page"
                            itemLabel="requests"
                        />
                    </div>
                )}

                <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                    <div className="p-5 overflow-x-auto">
                        <h2 className="text-base font-bold text-slate-900 mb-3">
                            My Released Issuance Slips
                        </h2>
                        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Reference #</th>
                                    <th className="py-2 px-3">Department</th>
                                    <th className="py-2 px-3">Received By</th>
                                    <th className="py-2 px-3">Verified Via</th>
                                    <th className="py-2 ss-sticky-action-th">Slip</th>
                                </tr>
                            </thead>
                            <tbody>
                                {releasedRows.map((req) => (
                                    <tr key={req.id} className="border-t border-slate-100">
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
                                        <td
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No released requisitions yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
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
