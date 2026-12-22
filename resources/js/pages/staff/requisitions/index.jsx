import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileCheck2, PackageCheck, Printer } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import IssuanceSlipModal from '../../../components/requisitions/IssuanceSlipModal';
import ReleaseRequisitionModal from '../../../components/requisitions/ReleaseRequisitionModal';
import WalkInRequisitionForm from '../../../components/requisitions/WalkInRequisitionForm';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { usePreferences } from '../../../contexts/PreferencesContext';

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
    const { t } = usePreferences();
    const [releaseTarget, setReleaseTarget] = useState(null);
    const [slipTarget, setSlipTarget] = useState(lastSlip);

    const releasableRows = Array.isArray(releasable) ? releasable : releasable?.data || [];
    const releasableTotal = releasable?.total ?? releasableRows.length;
    const releasedRows = Array.isArray(myReleased) ? myReleased : myReleased?.data || [];
    const releasableOffset = getRowOffset(releasable);
    const releasedOffset = getRowOffset(myReleased);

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
                            title={t('staff.req.ready_title', { count: releasableTotal })}
                            subtitle={t('staff.req.ready_sub')}
                            tone="emerald"
                        />
                        <div className="ss-card-body">
                            <div className="ss-table-wrap">
                                <table className="ss-table min-w-[720px]">
                                    <thead>
                                        <tr>
                                            <th className="ss-th-num">#</th>
                                            <th>{t('staff.req.col_ref_dept')}</th>
                                            <th>{t('staff.req.col_requester')}</th>
                                            <th>{t('staff.req.col_items')}</th>
                                            <th>{t('staff.req.col_status')}</th>
                                            <th className="ss-sticky-action-th">
                                                {t('staff.req.col_action')}
                                            </th>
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
                                                        {t('staff.req.appr_by', {
                                                            name: req.reviewer?.name || 'Head',
                                                        })}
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
                                                    {getStatusLabel(req.status)}
                                                </td>
                                                <td className="py-3 ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'release',
                                                                label: t(
                                                                    'staff.req.verify_release_btn'
                                                                ),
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
                                                        title={t('staff.req.ready_empty_title')}
                                                        description={t(
                                                            'staff.req.ready_empty_desc'
                                                        )}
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
                            itemLabel={t('staff.stock.item_requests')}
                        />
                    </div>
                )}

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={FileCheck2}
                        title={t('staff.req.released_title')}
                        subtitle={t('staff.req.released_sub')}
                        tone="blue"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.req.col_ref')}</th>
                                        <th>{t('staff.req.col_dept')}</th>
                                        <th>{t('staff.req.col_received_by')}</th>
                                        <th>{t('staff.req.col_verified_via')}</th>
                                        <th className="ss-sticky-action-th">
                                            {t('staff.req.col_slip')}
                                        </th>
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
                                                {getMethodLabel(req.pickup_verified_via)}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'print',
                                                            label: t('staff.req.print_slip_btn'),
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
                                                    title={t('staff.req.released_empty_title')}
                                                    description={t('staff.req.released_empty_desc')}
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
                        itemLabel={t('staff.req.item_slips')}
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
