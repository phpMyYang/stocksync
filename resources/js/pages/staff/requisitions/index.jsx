import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Building2,
    CheckCircle2,
    ClipboardCheck,
    FileCheck2,
    PackageCheck,
    Printer,
    RotateCcw,
    Search,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import IssuanceSlipModal from '../../../components/requisitions/IssuanceSlipModal';
import ReleaseRequisitionModal from '../../../components/requisitions/ReleaseRequisitionModal';
import StaffEncodedRequisitionsCard from '../../../components/requisitions/StaffEncodedRequisitionsCard';
import WalkInRequisitionForm from '../../../components/requisitions/WalkInRequisitionForm';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function StaffRequisitionsIndex({
    canRelease = false,
    canEncode = false,
    releasable = null,
    myEncoded = null,
    myReleased = null,
    filters = {},
    lastSlip = null,
    departments = [],
    officeSupplies = [],
    branding = {},
}) {
    const { t } = usePreferences();
    const [releaseTarget, setReleaseTarget] = useState(null);
    const [slipTarget, setSlipTarget] = useState(lastSlip);
    const [search, setSearch] = useState(filters.search || '');
    const [departmentId, setDepartmentId] = useState(filters.department_id || '');
    const firstRender = useRef(true);

    const releasableRows = Array.isArray(releasable) ? releasable : releasable?.data || [];
    const releasableTotal = releasable?.total ?? releasableRows.length;
    const releasedRows = Array.isArray(myReleased) ? myReleased : myReleased?.data || [];
    const releasableOffset = getRowOffset(releasable);
    const releasedOffset = getRowOffset(myReleased);
    const hasFilter = Boolean(search.trim() || departmentId);

    const deptFilterOptions = useMemo(
        () => [
            { value: '', label: t('staff.req.all_depts') },
            ...departments.map((d) => ({ value: d.id, label: `${d.name} (${d.code})` })),
        ],
        [departments, t]
    );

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

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            const params = {};
            if (search.trim()) params.search = search.trim();
            if (departmentId) params.department_id = departmentId;
            router.get('/staff/requisitions', params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [search, departmentId]);

    const resetFilters = () => {
        setSearch('');
        setDepartmentId('');
    };

    return (
        <AppLayout title="Department Requisition Releasing">
            <div className={slipTarget ? 'print:hidden' : ''}>
                {canEncode && (
                    <WalkInRequisitionForm
                        departments={departments}
                        officeSupplies={officeSupplies}
                    />
                )}

                {(canRelease || canEncode) && (
                    <div className="ss-card p-4 mb-6 flex flex-col sm:flex-row sm:items-end gap-3">
                        <div className="flex-1 min-w-0">
                            <FieldLabel icon={Search} size="xs">
                                {t('staff.req.col_ref_dept')}
                            </FieldLabel>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('staff.req.search_placeholder')}
                                className="ss-input"
                            />
                        </div>
                        <div className="w-full sm:w-64 shrink-0">
                            <FieldLabel icon={Building2} size="xs">
                                {t('staff.req.col_dept')}
                            </FieldLabel>
                            <PremiumSelect
                                searchable
                                value={departmentId}
                                onChange={setDepartmentId}
                                options={deptFilterOptions}
                                placeholder={t('staff.req.all_depts')}
                                searchPlaceholder={t('staff.req.dept_search')}
                            />
                        </div>
                        {hasFilter && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="ss-btn shrink-0 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                {t('staff.shifts.clear_filters')}
                            </button>
                        )}
                    </div>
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
                                        {releasableRows.map((req, idx) => {
                                            const approvedItems = (req.items || []).filter(
                                                (i) => Number(i.approved_qty) > 0
                                            );
                                            const hasShortage = approvedItems.some(
                                                (i) =>
                                                    Number(i.product?.stock_quantity ?? 0) <
                                                    Number(i.approved_qty)
                                            );
                                            return (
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
                                                            {approvedItems.map((i) => {
                                                                const isShort =
                                                                    Number(
                                                                        i.product?.stock_quantity ??
                                                                            0
                                                                    ) < Number(i.approved_qty);
                                                                return (
                                                                    <li
                                                                        key={i.id}
                                                                        className={
                                                                            isShort
                                                                                ? 'text-rose-700 font-semibold'
                                                                                : ''
                                                                        }
                                                                    >
                                                                        <strong>
                                                                            {i.approved_qty}
                                                                        </strong>{' '}
                                                                        {i.product?.unit_of_measure}{' '}
                                                                        {i.product?.name}
                                                                        {isShort && (
                                                                            <span className="ml-1 font-mono text-[10px]">
                                                                                (
                                                                                {
                                                                                    i.product
                                                                                        ?.stock_quantity
                                                                                }{' '}
                                                                                left)
                                                                            </span>
                                                                        )}
                                                                    </li>
                                                                );
                                                            })}
                                                        </ul>
                                                    </td>
                                                    <td className="py-3 px-3 space-y-1 ss-td-nowrap">
                                                        <span className="uppercase font-semibold text-emerald-700 block">
                                                            {getStatusLabel(req.status)}
                                                        </span>
                                                        {hasShortage && (
                                                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 px-2 py-0.5 text-[10px] font-bold">
                                                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                                                {t('staff.req.shortage_badge')}
                                                            </span>
                                                        )}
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
                                            );
                                        })}
                                        {releasableRows.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="ss-td-empty">
                                                    <EmptyState
                                                        icon={CheckCircle2}
                                                        tone="emerald"
                                                        title={
                                                            hasFilter
                                                                ? t(
                                                                      'staff.shifts.filtered_empty_title'
                                                                  )
                                                                : t('staff.req.ready_empty_title')
                                                        }
                                                        description={
                                                            hasFilter
                                                                ? t(
                                                                      'staff.shifts.filtered_empty_desc'
                                                                  )
                                                                : t('staff.req.ready_empty_desc')
                                                        }
                                                        action={
                                                            hasFilter
                                                                ? {
                                                                      label: t(
                                                                          'staff.shifts.clear_filters'
                                                                      ),
                                                                      icon: RotateCcw,
                                                                      variant: 'outline',
                                                                      onClick: resetFilters,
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
                        <ServerPagination
                            paginator={releasable}
                            pageName="releasable_page"
                            perPageParam="releasable_per_page"
                            itemLabel={t('staff.stock.item_requests')}
                        />
                    </div>
                )}

                {canEncode && <StaffEncodedRequisitionsCard myEncoded={myEncoded} />}

                {(canRelease || releasedRows.length > 0) && (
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
                                                <td className="py-2.5 px-3">
                                                    {req.department?.name}
                                                </td>
                                                <td className="py-2.5 px-3">
                                                    {req.received_by_name}
                                                </td>
                                                <td className="py-2.5 px-3 uppercase font-semibold text-emerald-700 ss-td-nowrap">
                                                    {getMethodLabel(req.pickup_verified_via)}
                                                </td>
                                                <td className="py-2.5 ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'print',
                                                                label: t(
                                                                    'staff.req.print_slip_btn'
                                                                ),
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
                                                        description={t(
                                                            'staff.req.released_empty_desc'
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
                            paginator={myReleased}
                            pageName="released_page"
                            perPageParam="released_per_page"
                            itemLabel={t('staff.req.item_slips')}
                        />
                    </div>
                )}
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
