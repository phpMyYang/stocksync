import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    Check,
    Filter,
    RotateCcw,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel, { CharCounter } from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import StockAdjustmentForm from '../../../components/inventory/StockAdjustmentForm';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function AdjustmentsIndex({
    adjustments,
    products = [],
    adjustmentTypes = [],
    selectedStatus = 'all',
    filters = {},
}) {
    const { t } = usePreferences();
    const [reviewRemarks, setReviewRemarks] = useState({});
    const [search, setSearch] = useState(filters.search || '');
    const [typeFilter, setTypeFilter] = useState(filters.adjustment_type || '');
    const firstRender = useRef(true);
    const confirm = useConfirm();

    const typeOptions = useMemo(
        () => adjustmentTypes.map((item) => ({ value: item.value, label: item.label })),
        [adjustmentTypes]
    );

    const typeFilterOptions = useMemo(
        () => [{ value: '', label: t('head.adj.all_types') }, ...typeOptions],
        [typeOptions, t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return undefined;
        }
        const timer = setTimeout(() => {
            router.get(
                '/head/inventory/adjustments',
                {
                    status: selectedStatus !== 'all' ? selectedStatus : undefined,
                    search: search || undefined,
                    adjustment_type: typeFilter || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search, typeFilter]);

    const getStatusLabel = (st) => {
        if (st === 'all') return t('head.adj.status_all');
        const key = `portal.status_${st}`;
        const translated = t(key);
        return translated === key ? st : translated;
    };

    const rows = adjustments?.data || [];
    const rowOffset = getRowOffset(adjustments);

    const review = async (id, decision) => {
        const adj = rows.find((r) => r.id === id);
        const isApprove = decision === 'approve';
        const ok = await confirm({
            title: isApprove
                ? t('head.adj.confirm_approve_title')
                : t('head.adj.confirm_reject_title'),
            message: isApprove
                ? t('head.adj.confirm_approve_msg')
                : t('head.adj.confirm_reject_msg'),
            confirmLabel: isApprove ? t('head.adj.approve_short') : t('head.adj.reject_short'),
            tone: isApprove ? 'emerald' : 'rose',
            details: [
                { label: t('staff.req.col_ref'), value: adj?.reference_number || '-' },
                { label: t('staff.stock.product_label'), value: adj?.product?.name || '-' },
                {
                    label: t('head.adj.delta_label'),
                    value: adj ? `${adj.quantity_delta > 0 ? '+' : ''}${adj.quantity_delta}` : '-',
                },
            ],
        });
        if (!ok) return;
        router.post(
            `/head/inventory/adjustments/${id}/review`,
            { decision, review_remarks: reviewRemarks[id] || '' },
            { preserveScroll: true }
        );
    };

    const hasFilters = Boolean(selectedStatus !== 'all' || search || typeFilter);

    return (
        <AppLayout title="Stock Adjustments & Approval Queue">
            <StockAdjustmentForm products={products} typeOptions={typeOptions} />

            <div className="ss-card p-4 mb-5 space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>{t('head.adj.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('head.adj.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={AlertTriangle}>{t('head.prod.col_type')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            clearable
                            value={typeFilter}
                            onChange={setTypeFilter}
                            options={typeFilterOptions}
                            placeholder={t('head.adj.all_types')}
                        />
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    {['all', 'pending', 'approved', 'rejected'].map((st) => (
                        <button
                            key={st}
                            type="button"
                            onClick={() =>
                                router.get(
                                    '/head/inventory/adjustments',
                                    {
                                        status: st === 'all' ? undefined : st,
                                        search: search || undefined,
                                        adjustment_type: typeFilter || undefined,
                                    },
                                    { preserveState: true, replace: true }
                                )
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase cursor-pointer ${
                                selectedStatus === st
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-emerald-100 text-slate-700'
                            }`}
                        >
                            <Filter className="h-3 w-3" />
                            {getStatusLabel(st)}
                        </button>
                    ))}
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={SlidersHorizontal}
                    title={t('head.adj.table_title')}
                    subtitle={t('head.adj.table_sub')}
                    tone="amber"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[800px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('head.adj.col_ref_prod')}</th>
                                    <th>{t('head.adj.col_type_delta')}</th>
                                    <th>{t('head.adj.col_reason_req')}</th>
                                    <th>{t('staff.req.col_status')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('head.adj.col_review')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((adj, idx) => (
                                    <tr key={adj.id} className="align-top">
                                        <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                        <td className="py-3 pr-3">
                                            <div className="font-mono font-semibold text-slate-900">
                                                {adj.reference_number}
                                            </div>
                                            <div className="text-slate-700">
                                                {adj.product?.name}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <div className="uppercase font-semibold text-slate-700">
                                                {String(adj.adjustment_type).replaceAll('_', ' ')}
                                            </div>
                                            <div
                                                className={`font-mono font-bold ${
                                                    adj.quantity_delta > 0
                                                        ? 'text-emerald-700'
                                                        : 'text-rose-700'
                                                }`}
                                            >
                                                {adj.quantity_delta > 0
                                                    ? `+${adj.quantity_delta}`
                                                    : adj.quantity_delta}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 text-slate-700">
                                            <div title={adj.reason} className="ss-cell-clamp">
                                                {adj.reason}
                                            </div>
                                            <div className="text-[11px] text-slate-400 mt-0.5">
                                                {t('head.adj.by_requester', {
                                                    name: adj.requester?.name || '-',
                                                    role: adj.requester?.role || '-',
                                                })}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <span
                                                className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                    adj.status === 'approved'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : adj.status === 'rejected'
                                                          ? 'bg-rose-100 text-rose-700'
                                                          : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {getStatusLabel(adj.status)}
                                            </span>
                                            {adj.reviewer && (
                                                <div className="text-[11px] text-slate-400 mt-0.5">
                                                    {adj.reviewer.name}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3 ss-sticky-action-td">
                                            {adj.status === 'pending' ? (
                                                <div className="flex flex-col items-end gap-1.5">
                                                    <div className="flex items-center gap-1.5">
                                                        <CharCounter
                                                            value={reviewRemarks[adj.id] || ''}
                                                            maxLength={500}
                                                        />
                                                        <input
                                                            type="text"
                                                            maxLength={500}
                                                            placeholder={t(
                                                                'head.adj.remarks_placeholder'
                                                            )}
                                                            value={reviewRemarks[adj.id] || ''}
                                                            onChange={(e) =>
                                                                setReviewRemarks((prev) => ({
                                                                    ...prev,
                                                                    [adj.id]: e.target.value,
                                                                }))
                                                            }
                                                            className="ss-input-sm w-44"
                                                        />
                                                    </div>
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'approve',
                                                                label: t('head.adj.approve_btn'),
                                                                icon: Check,
                                                                tone: 'solidEmerald',
                                                                onClick: () =>
                                                                    review(adj.id, 'approve'),
                                                            },
                                                            {
                                                                key: 'reject',
                                                                label: t('head.adj.reject_btn'),
                                                                icon: X,
                                                                tone: 'rose',
                                                                onClick: () =>
                                                                    review(adj.id, 'reject'),
                                                            },
                                                        ]}
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-slate-400">
                                                    {adj.review_remarks ||
                                                        t('head.adj.reviewed_fallback')}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="ss-td-empty">
                                            <EmptyState
                                                icon={SlidersHorizontal}
                                                tone="amber"
                                                title={
                                                    selectedStatus !== 'all'
                                                        ? t('head.adj.empty_filtered_title', {
                                                              status: getStatusLabel(
                                                                  selectedStatus
                                                              ),
                                                          })
                                                        : t('head.adj.empty_title')
                                                }
                                                description={
                                                    selectedStatus !== 'all'
                                                        ? t('head.adj.empty_filtered_desc')
                                                        : t('head.adj.empty_desc')
                                                }
                                                action={
                                                    hasFilters
                                                        ? {
                                                              label: t('head.adj.show_all'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  setTypeFilter('');
                                                                  router.get(
                                                                      '/head/inventory/adjustments',
                                                                      {},
                                                                      {
                                                                          preserveState: true,
                                                                          replace: true,
                                                                      }
                                                                  );
                                                              },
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
                <ServerPagination paginator={adjustments} itemLabel={t('head.adj.item_label')} />
            </div>
        </AppLayout>
    );
}
