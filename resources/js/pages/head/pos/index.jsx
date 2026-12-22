import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Ban, Banknote, Check, CheckCircle2, Clock, Receipt, X } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import { CharCounter } from '../../../components/ui/FieldLabel';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader, KpiCard } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import HeadOverridePinForm from '../../../components/pos/HeadOverridePinForm';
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
    stats = {},
}) {
    const { t } = usePreferences();
    const [verifyNotes, setVerifyNotes] = useState({});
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

    const switchTab = (tab) => {
        router.get('/head/pos', { tab }, { preserveState: true, replace: true });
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

    return (
        <AppLayout title="POS Oversight, Void Approvals & Cash Remittance">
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

            <div className="flex flex-wrap gap-2 mb-4">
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
                        activeTab === 'voids' ? 'amber' : activeTab === 'sales' ? 'emerald' : 'blue'
                    }
                />
                <div className="ss-card-body">
                    {activeTab === 'shifts' && (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[800px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('head.pos.col_shift_cashier')}</th>
                                        <th className="text-right">
                                            {t('staff.shifts.col_expected')}
                                        </th>
                                        <th className="text-right">
                                            {t('staff.shifts.col_declared')}
                                        </th>
                                        <th className="text-right">
                                            {t('staff.shifts.col_variance')}
                                        </th>
                                        <th>{t('staff.shifts.col_status')}</th>
                                        <th className="ss-sticky-action-th">
                                            {t('head.pos.col_remittance')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {shiftRows.map((sh, idx) => (
                                        <tr key={sh.id} className="align-top">
                                            <td className="ss-td-num">{shiftOffset + idx + 1}</td>
                                            <td className="py-3 pr-3">
                                                <div className="font-mono font-semibold text-slate-900">
                                                    {sh.shift_number}
                                                </div>
                                                <div className="text-slate-600">
                                                    {t('head.pos.sales_count', {
                                                        name: sh.user?.name || '-',
                                                        count: sh.sales_count ?? 0,
                                                    })}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 text-right ss-money">
                                                {formatCurrency(sh.expected_cash)}
                                            </td>
                                            <td className="py-3 px-3 text-right ss-money">
                                                {sh.declared_cash !== null
                                                    ? formatCurrency(sh.declared_cash)
                                                    : '-'}
                                            </td>
                                            <td className="py-3 px-3 text-right ss-money font-bold">
                                                {sh.variance !== null ? (
                                                    <span
                                                        className={
                                                            Number(sh.variance) < 0
                                                                ? 'text-rose-700'
                                                                : Number(sh.variance) > 0
                                                                  ? 'text-blue-700'
                                                                  : 'text-emerald-700'
                                                        }
                                                    >
                                                        {formatCurrency(sh.variance)}
                                                    </span>
                                                ) : (
                                                    '-'
                                                )}
                                            </td>
                                            <td className="py-3 px-3 uppercase font-semibold">
                                                {statusLabel(sh.status)}
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                {sh.status === 'closed' ? (
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <CharCounter
                                                            value={verifyNotes[sh.id] || ''}
                                                            maxLength={300}
                                                        />
                                                        <input
                                                            type="text"
                                                            maxLength={300}
                                                            placeholder={t(
                                                                'head.pos.verify_note_placeholder'
                                                            )}
                                                            value={verifyNotes[sh.id] || ''}
                                                            onChange={(e) =>
                                                                setVerifyNotes((prev) => ({
                                                                    ...prev,
                                                                    [sh.id]: e.target.value,
                                                                }))
                                                            }
                                                            className="ss-input-sm w-40"
                                                        />
                                                        <ActionButtons
                                                            actions={[
                                                                {
                                                                    key: 'verify',
                                                                    label: t('head.pos.verify_btn'),
                                                                    icon: CheckCircle2,
                                                                    tone: 'solidEmerald',
                                                                    onClick: () =>
                                                                        verifyShift(sh.id),
                                                                },
                                                            ]}
                                                        />
                                                    </div>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400">
                                                        {sh.verifier
                                                            ? t('head.pos.verified_by', {
                                                                  name: sh.verifier.name,
                                                              })
                                                            : t('status.open')}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {shiftRows.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Clock}
                                                    tone="blue"
                                                    title={t('head.pos.empty_shifts_title')}
                                                    description={t('head.pos.empty_shifts_desc')}
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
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
                                            <td className="ss-td-num">{voidOffset + idx + 1}</td>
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
                                                <div title={vr.reason} className="ss-cell-clamp">
                                                    {vr.reason}
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 uppercase font-semibold">
                                                {statusLabel(vr.status)}
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                {vr.status === 'pending' ? (
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'approve',
                                                                label: t('head.pos.approve_void'),
                                                                icon: Check,
                                                                tone: 'solidRose',
                                                                onClick: () =>
                                                                    reviewVoid(vr.id, 'approve'),
                                                            },
                                                            {
                                                                key: 'reject',
                                                                label: t('head.pos.reject_void'),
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
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {activeTab === 'sales' && (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[720px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.shifts.col_receipt')}</th>
                                        <th>{t('staff.shifts.col_date')}</th>
                                        <th>{t('head.pos.col_cashier_shift')}</th>
                                        <th>{t('staff.shifts.col_status')}</th>
                                        <th className="text-right">
                                            {t('staff.shifts.col_total')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {saleRows.map((sale, idx) => (
                                        <tr key={sale.id}>
                                            <td className="ss-td-num">{saleOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {sale.receipt_number}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-500">
                                                {String(sale.created_at)
                                                    .replace('T', ' ')
                                                    .slice(0, 19)}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                <div>{sale.cashier?.name}</div>
                                                <div className="font-mono text-[11px] text-slate-400">
                                                    {sale.shift?.shift_number}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-3 uppercase font-semibold">
                                                {statusLabel(sale.status)}
                                            </td>
                                            <td className="py-2.5 pl-3 text-right ss-money font-bold">
                                                {formatCurrency(sale.total_amount)}
                                            </td>
                                        </tr>
                                    ))}
                                    {saleRows.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Receipt}
                                                    tone="slate"
                                                    title={t('head.pos.empty_sales_title')}
                                                    description={t('head.pos.empty_sales_desc')}
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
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
        </AppLayout>
    );
}
