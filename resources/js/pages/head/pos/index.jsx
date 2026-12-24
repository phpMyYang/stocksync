import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Ban,
    Banknote,
    Check,
    CheckCircle2,
    Clock,
    Filter,
    Receipt,
    RotateCcw,
    Search,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader, KpiCard } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import HeadOverridePinForm from '../../../components/pos/HeadOverridePinForm';
import HeadPosShiftsTable from '../../../components/pos/HeadPosShiftsTable';
import HeadPosSalesTable from '../../../components/pos/HeadPosSalesTable';
import ReceiptModal from '../../../components/pos/ReceiptModal';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
} from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function HeadPosOversightIndex({
    activeTab = 'shifts',
    shifts = null,
    voidRequests = null,
    recentSales = null,
    hasOverridePin = false,
    filters = {},
    branding = {},
    stats = {},
}) {
    const { t } = usePreferences();
    const [verifyNotes, setVerifyNotes] = useState({});
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [selectedSale, setSelectedSale] = useState(null);
    const firstRender = useRef(true);
    const confirm = useConfirm();

    const shiftRows = Array.isArray(shifts) ? shifts : shifts?.data || [];
    const voidRows = Array.isArray(voidRequests) ? voidRequests : voidRequests?.data || [];
    const saleRows = Array.isArray(recentSales) ? recentSales : recentSales?.data || [];
    const shiftOffset = getRowOffset(shifts);
    const voidOffset = getRowOffset(voidRequests);
    const saleOffset = getRowOffset(recentSales);

    const statusLabel = (st) => {
        const direct = t(`status.${st}`);
        if (direct !== `status.${st}`) return direct;
        const portal = t(`portal.status_${st}`);
        return portal !== `portal.status_${st}` ? portal : st;
    };

    const statusOptions = useMemo(() => {
        const base = [{ value: '', label: t('admin.acc.all_statuses') }];
        if (activeTab === 'voids') {
            return [
                ...base,
                { value: 'pending', label: statusLabel('pending') },
                { value: 'approved', label: statusLabel('approved') },
                { value: 'rejected', label: statusLabel('rejected') },
            ];
        }
        if (activeTab === 'sales') {
            return [
                ...base,
                { value: 'completed', label: statusLabel('completed') },
                { value: 'voided', label: statusLabel('voided') },
            ];
        }
        return [
            ...base,
            { value: 'open', label: statusLabel('open') },
            { value: 'closed', label: statusLabel('closed') },
            { value: 'verified', label: statusLabel('verified') },
        ];
    }, [activeTab, t]);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return undefined;
        }
        const timer = setTimeout(() => {
            router.get(
                '/head/pos',
                {
                    tab: activeTab,
                    search: search || undefined,
                    status: statusFilter || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    const switchTab = (tab) => {
        setSearch('');
        setStatusFilter('');
        router.get('/head/pos', { tab }, { preserveState: true, replace: true });
    };

    const resetFilters = () => {
        setSearch('');
        setStatusFilter('');
        router.get('/head/pos', { tab: activeTab }, { preserveState: true, replace: true });
    };

    const verifyShift = async (shiftId) => {
        const sh = shiftRows.find((s) => s.id === shiftId);
        const ok = await confirm({
            title: t('head.pos.verify_confirm_title'),
            message: t('head.pos.verify_confirm_msg'),
            confirmLabel: t('head.pos.verify_confirm_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.shifts.col_shift_short'), value: sh?.shift_number || '-' },
                {
                    label: t('head.pos.declared_cash'),
                    value: sh?.declared_cash !== null ? formatCurrency(sh.declared_cash) : '-',
                },
            ],
        });
        if (!ok) return;
        router.post(
            `/head/pos/shifts/${shiftId}/verify`,
            { notes: verifyNotes[shiftId] || '' },
            { preserveScroll: true }
        );
    };

    const reviewVoid = async (voidId, decision) => {
        const vr = voidRows.find((v) => v.id === voidId);
        const isApprove = decision === 'approve';
        const ok = await confirm({
            title: isApprove ? t('head.pos.void_approve_title') : t('head.pos.void_reject_title'),
            message: isApprove ? t('head.pos.void_approve_msg') : t('head.pos.void_reject_msg'),
            confirmLabel: isApprove ? t('head.pos.approve_void') : t('head.pos.reject_request_btn'),
            tone: isApprove ? 'rose' : 'amber',
            details: [
                { label: t('staff.shifts.col_receipt'), value: vr?.sale?.receipt_number || '-' },
                { label: t('pos.void.amount'), value: formatCurrency(vr?.sale?.total_amount) },
            ],
        });
        if (!ok) return;
        router.post(
            `/head/pos/void-requests/${voidId}/review`,
            { decision },
            { preserveScroll: true }
        );
    };

    const hasFilters = Boolean(search || statusFilter);

    return (
        <AppLayout title="POS Oversight, Void Approvals & Cash Remittance">
            <div className={selectedSale ? 'print:hidden' : ''}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <KpiCard
                        icon={Banknote}
                        tone="emerald"
                        label={t('head.pos.kpi_revenue')}
                        value={formatCompactCurrency(stats.today_revenue)}
                        fullValue={formatCurrency(stats.today_revenue)}
                        subtitle={t('head.pos.kpi_revenue_sub')}
                    />
                    <KpiCard
                        icon={Ban}
                        tone="amber"
                        label={t('head.pos.kpi_voids')}
                        value={formatCompactNumber(stats.pending_voids)}
                        fullValue={formatNumber(stats.pending_voids)}
                        subtitle={t('head.pos.kpi_voids_sub')}
                    />
                    <KpiCard
                        icon={Clock}
                        tone="blue"
                        label={t('head.pos.kpi_shifts')}
                        value={formatCompactNumber(stats.unverified_shifts)}
                        fullValue={formatNumber(stats.unverified_shifts)}
                        subtitle={t('head.pos.kpi_shifts_sub')}
                    />
                </div>

                <HeadOverridePinForm hasOverridePin={hasOverridePin} />

                <div className="ss-card p-4 mb-5 space-y-3.5">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'shifts', label: t('head.pos.tab_shifts'), icon: Clock },
                            {
                                id: 'voids',
                                label: t('head.pos.tab_voids', { count: stats.pending_voids || 0 }),
                                icon: Ban,
                            },
                            { id: 'sales', label: t('head.pos.tab_sales'), icon: Receipt },
                        ].map((tab) => {
                            const Icon = tab.icon;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => switchTab(tab.id)}
                                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                                        activeTab === tab.id
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-white border border-emerald-100 text-slate-700'
                                    }`}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <FieldLabel icon={Search}>{t('head.pos.search_label')}</FieldLabel>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={t('head.pos.search_placeholder')}
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel icon={Filter}>{t('staff.req.col_status')}</FieldLabel>
                            <PremiumSelect
                                searchable={false}
                                clearable
                                value={statusFilter}
                                onChange={setStatusFilter}
                                options={statusOptions}
                                placeholder={t('admin.acc.all_statuses')}
                            />
                        </div>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={activeTab === 'voids' ? Ban : activeTab === 'sales' ? Receipt : Clock}
                        title={
                            activeTab === 'voids'
                                ? t('head.pos.voids_title')
                                : activeTab === 'sales'
                                  ? t('head.pos.sales_title')
                                  : t('head.pos.shifts_title')
                        }
                        subtitle={
                            activeTab === 'voids'
                                ? t('head.pos.voids_sub')
                                : activeTab === 'sales'
                                  ? t('head.pos.sales_sub')
                                  : t('head.pos.shifts_sub')
                        }
                        tone={
                            activeTab === 'voids'
                                ? 'amber'
                                : activeTab === 'sales'
                                  ? 'emerald'
                                  : 'blue'
                        }
                    />
                    <div className="ss-card-body">
                        {activeTab === 'shifts' && (
                            <HeadPosShiftsTable
                                shiftRows={shiftRows}
                                shiftOffset={shiftOffset}
                                verifyNotes={verifyNotes}
                                setVerifyNotes={setVerifyNotes}
                                statusLabel={statusLabel}
                                onVerifyShift={verifyShift}
                                hasFilters={hasFilters}
                                onResetFilters={resetFilters}
                            />
                        )}

                        {activeTab === 'voids' && (
                            <div className="ss-table-wrap">
                                <table className="ss-table min-w-[740px]">
                                    <thead>
                                        <tr>
                                            <th className="ss-th-num">#</th>
                                            <th>{t('staff.shifts.col_receipt')}</th>
                                            <th>{t('staff.req.col_requester')}</th>
                                            <th>{t('staff.stock.reason_label')}</th>
                                            <th>{t('staff.shifts.col_status')}</th>
                                            <th className="ss-sticky-action-th">
                                                {t('head.pos.col_decision')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {voidRows.map((vr, idx) => (
                                            <tr key={vr.id}>
                                                <td className="ss-td-num">
                                                    {voidOffset + idx + 1}
                                                </td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-mono font-semibold text-slate-900">
                                                        {vr.sale?.receipt_number}
                                                    </div>
                                                    <div className="ss-money text-[11px] text-slate-500">
                                                        {formatCurrency(vr.sale?.total_amount)}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3">{vr.requester?.name}</td>
                                                <td className="py-3 px-3 text-slate-700">
                                                    <div
                                                        title={vr.reason}
                                                        className="ss-cell-clamp"
                                                    >
                                                        {vr.reason}
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 uppercase font-semibold ss-td-nowrap">
                                                    {statusLabel(vr.status)}
                                                </td>
                                                <td className="py-3 ss-sticky-action-td">
                                                    {vr.status === 'pending' ? (
                                                        <ActionButtons
                                                            actions={[
                                                                {
                                                                    key: 'approve',
                                                                    label: t(
                                                                        'head.pos.approve_void'
                                                                    ),
                                                                    icon: Check,
                                                                    tone: 'solidRose',
                                                                    onClick: () =>
                                                                        reviewVoid(
                                                                            vr.id,
                                                                            'approve'
                                                                        ),
                                                                },
                                                                {
                                                                    key: 'reject',
                                                                    label: t(
                                                                        'head.pos.reject_void'
                                                                    ),
                                                                    icon: X,
                                                                    tone: 'default',
                                                                    onClick: () =>
                                                                        reviewVoid(vr.id, 'reject'),
                                                                },
                                                            ]}
                                                        />
                                                    ) : (
                                                        <span className="text-[11px] text-slate-400">
                                                            {t('head.pos.by_approver', {
                                                                name: vr.approver?.name || '-',
                                                            })}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {voidRows.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="ss-td-empty">
                                                    <EmptyState
                                                        icon={CheckCircle2}
                                                        tone="emerald"
                                                        title={t('head.pos.empty_voids_title')}
                                                        description={t('head.pos.empty_voids_desc')}
                                                        action={
                                                            hasFilters
                                                                ? {
                                                                      label: t(
                                                                          'head.prod.reset_filters'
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
                        )}

                        {activeTab === 'sales' && (
                            <HeadPosSalesTable
                                saleRows={saleRows}
                                saleOffset={saleOffset}
                                statusLabel={statusLabel}
                                onViewReceipt={setSelectedSale}
                                hasFilters={hasFilters}
                                onResetFilters={resetFilters}
                            />
                        )}
                    </div>

                    {activeTab === 'shifts' && (
                        <ServerPagination
                            paginator={shifts}
                            pageName="shifts_page"
                            perPageParam="shifts_per_page"
                            itemLabel={t('staff.shifts.item_shifts')}
                        />
                    )}
                    {activeTab === 'voids' && (
                        <ServerPagination
                            paginator={voidRequests}
                            pageName="voids_page"
                            perPageParam="voids_per_page"
                            itemLabel={t('head.pos.item_voids')}
                        />
                    )}
                    {activeTab === 'sales' && (
                        <ServerPagination
                            paginator={recentSales}
                            pageName="sales_page"
                            perPageParam="sales_per_page"
                            itemLabel={t('head.pos.item_sales')}
                        />
                    )}
                </div>
            </div>

            <ReceiptModal
                sale={selectedSale}
                branding={branding}
                onClose={() => setSelectedSale(null)}
            />
        </AppLayout>
    );
}
