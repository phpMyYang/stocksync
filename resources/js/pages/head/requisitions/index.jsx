import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Building2,
    CheckCircle2,
    ClipboardList,
    Clock,
    Filter,
    PackageCheck,
    RotateCcw,
    Search,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { KpiCard } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import RequisitionReviewCard from '../../../components/requisitions/RequisitionReviewCard';
import IssuanceSlipModal from '../../../components/requisitions/IssuanceSlipModal';
import { formatCompactNumber, formatNumber } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function HeadRequisitionsIndex({
    requisitions,
    departments = [],
    departmentMonthlyUsed = {},
    branding = {},
    filters = {},
    stats = {},
}) {
    const { t } = usePreferences();
    const [status, setStatus] = useState(filters.status || 'all');
    const [departmentId, setDepartmentId] = useState(filters.department_id || '');
    const [search, setSearch] = useState(filters.search || '');
    const [activeSlip, setActiveSlip] = useState(null);
    const firstRender = useRef(true);

    const statusOptions = useMemo(
        () => [
            { value: 'all', label: t('head.req.all_statuses') },
            { value: 'pending', label: t('portal.status_pending') },
            { value: 'approved', label: t('portal.status_approved') },
            { value: 'partially_approved', label: t('portal.status_partially_approved') },
            { value: 'ready_for_pickup', label: t('portal.status_ready_for_pickup') },
            { value: 'released', label: t('portal.status_released') },
            { value: 'rejected', label: t('portal.status_rejected') },
        ],
        [t]
    );

    const departmentFilterOptions = useMemo(
        () => [
            { value: '', label: t('head.req.all_depts') },
            ...departments.map((d) => ({
                value: d.id,
                label: d.name,
                badge: d.code,
                keywords: d.code,
            })),
        ],
        [departments, t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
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
        return () => clearTimeout(timer);
    }, [status, departmentId, search]);

    const rows = requisitions?.data || [];
    const hasFilters = Boolean(status !== 'all' || departmentId || search);

    return (
        <AppLayout title="Department Requisition Approval Queue">
            <div className={activeSlip ? 'print:hidden' : ''}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                    <KpiCard
                        icon={Clock}
                        tone="amber"
                        label={t('head.req.kpi_pending')}
                        value={formatCompactNumber(stats.pending)}
                        fullValue={formatNumber(stats.pending)}
                        subtitle={t('head.req.kpi_pending_sub')}
                    />
                    <KpiCard
                        icon={PackageCheck}
                        tone="emerald"
                        label={t('head.req.kpi_ready')}
                        value={formatCompactNumber(stats.ready)}
                        fullValue={formatNumber(stats.ready)}
                        subtitle={t('head.req.kpi_ready_sub')}
                    />
                    <KpiCard
                        icon={CheckCircle2}
                        tone="blue"
                        label={t('head.req.kpi_released')}
                        value={formatCompactNumber(stats.released_today)}
                        fullValue={formatNumber(stats.released_today)}
                        subtitle={t('head.req.kpi_released_sub')}
                    />
                </div>

                <div className="ss-card p-4 mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                        <FieldLabel icon={Filter}>{t('head.req.filter_status')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            value={status}
                            onChange={(val) => setStatus(val || 'all')}
                            options={statusOptions}
                            placeholder={t('head.req.all_statuses')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Building2}>{t('head.req.filter_dept')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={departmentId}
                            onChange={setDepartmentId}
                            options={departmentFilterOptions}
                            placeholder={t('head.req.all_depts')}
                            searchPlaceholder={t('staff.req.dept_search')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Search}>{t('head.req.filter_search')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('head.req.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    {rows.map((req) => (
                        <RequisitionReviewCard
                            key={req.id}
                            req={req}
                            monthlyUsed={Number(departmentMonthlyUsed[req.department_id] || 0)}
                            onViewSlip={setActiveSlip}
                        />
                    ))}
                    {rows.length === 0 && (
                        <div className="ss-card p-6">
                            <EmptyState
                                icon={ClipboardList}
                                tone="amber"
                                title={
                                    hasFilters
                                        ? t('head.req.empty_match_title')
                                        : t('head.req.empty_title')
                                }
                                description={
                                    hasFilters
                                        ? t('head.req.empty_match_desc')
                                        : t('head.req.empty_desc')
                                }
                                action={
                                    hasFilters
                                        ? {
                                              label: t('head.prod.reset_filters'),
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
                    <ServerPagination
                        paginator={requisitions}
                        itemLabel={t('head.req.item_label')}
                    />
                </div>
            </div>
            <IssuanceSlipModal
                slip={activeSlip}
                branding={branding}
                onClose={() => setActiveSlip(null)}
            />
        </AppLayout>
    );
}
