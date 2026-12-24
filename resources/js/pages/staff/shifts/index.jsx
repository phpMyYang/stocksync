import { useEffect, useMemo, useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    Banknote,
    Clock,
    Filter,
    Receipt,
    RotateCcw,
    Search,
    ShoppingBag,
    ShoppingCart,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import ReceiptModal from '../../../components/pos/ReceiptModal';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader, KpiCard } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import {
    formatCompactCurrency,
    formatCompactNumber,
    formatCurrency,
    formatNumber,
} from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function StaffShiftsIndex({
    shifts = null,
    sales = null,
    filters = {},
    summary = {},
    branding = {},
}) {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const canAccessPos = Boolean(auth?.permissions?.can_access_pos);

    const [selectedReceipt, setSelectedReceipt] = useState(null);
    const [shiftSearch, setShiftSearch] = useState(filters.shift_search || '');
    const [shiftStatus, setShiftStatus] = useState(filters.shift_status || '');
    const [saleSearch, setSaleSearch] = useState(filters.sale_search || '');
    const [saleStatus, setSaleStatus] = useState(filters.sale_status || '');
    const firstRender = useRef(true);

    const shiftRows = Array.isArray(shifts) ? shifts : shifts?.data || [];
    const saleRows = Array.isArray(sales) ? sales : sales?.data || [];
    const shiftOffset = getRowOffset(shifts);
    const saleOffset = getRowOffset(sales);

    const statusLabel = (st) => {
        const key = `status.${st}`;
        const translated = t(key);
        return translated === key ? st : translated;
    };

    const shiftStatusOptions = useMemo(
        () => [
            { value: '', label: t('staff.shifts.status_all') },
            { value: 'open', label: t('status.open') },
            { value: 'closed', label: t('status.closed') },
            { value: 'verified', label: t('status.verified') },
        ],
        [t]
    );

    const saleStatusOptions = useMemo(
        () => [
            { value: '', label: t('staff.shifts.status_all') },
            { value: 'completed', label: t('status.completed') },
            { value: 'voided', label: t('status.voided') },
        ],
        [t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            const params = {};
            if (shiftSearch.trim()) params.shift_search = shiftSearch.trim();
            if (shiftStatus) params.shift_status = shiftStatus;
            if (saleSearch.trim()) params.sale_search = saleSearch.trim();
            if (saleStatus) params.sale_status = saleStatus;
            router.get('/staff/shifts', params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [shiftSearch, shiftStatus, saleSearch, saleStatus]);

    const hasShiftFilters = Boolean(shiftSearch.trim() || shiftStatus);
    const hasSaleFilters = Boolean(saleSearch.trim() || saleStatus);

    return (
        <AppLayout title="My Shift & Transaction Log">
            <div className={selectedReceipt ? 'print:hidden' : ''}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                    <KpiCard
                        icon={Banknote}
                        tone="emerald"
                        label={t('staff.shifts.kpi_sales')}
                        value={formatCompactCurrency(summary.today_sales)}
                        fullValue={formatCurrency(summary.today_sales)}
                        subtitle={t('staff.shifts.kpi_sales_sub')}
                    />
                    <KpiCard
                        icon={ShoppingBag}
                        tone="blue"
                        label={t('staff.shifts.kpi_tx')}
                        value={formatCompactNumber(summary.today_count)}
                        fullValue={formatNumber(summary.today_count)}
                        subtitle={t('staff.shifts.kpi_tx_sub')}
                    />
                </div>

                <div className="ss-card mb-6 overflow-hidden">
                    <CardHeader
                        icon={Clock}
                        title={t('staff.shifts.history_title')}
                        subtitle={t('staff.shifts.history_sub')}
                        tone="blue"
                    />
                    <div className="ss-card-body space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-6">
                                <FieldLabel icon={Search} size="xs">
                                    {t('staff.shifts.col_shift')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    value={shiftSearch}
                                    onChange={(e) => setShiftSearch(e.target.value)}
                                    placeholder={t('staff.shifts.search_shifts_placeholder')}
                                    className="ss-input"
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <FieldLabel icon={Filter} size="xs">
                                    {t('staff.shifts.col_status')}
                                </FieldLabel>
                                <PremiumSelect
                                    value={shiftStatus}
                                    onChange={setShiftStatus}
                                    options={shiftStatusOptions}
                                    placeholder={t('staff.shifts.status_all')}
                                />
                            </div>
                            <div className="sm:col-span-2 flex justify-end">
                                {hasShiftFilters && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShiftSearch('');
                                            setShiftStatus('');
                                        }}
                                        className="ss-btn w-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        {t('staff.shifts.clear_filters')}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[720px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.shifts.col_shift')}</th>
                                        <th>{t('staff.shifts.col_opened_closed')}</th>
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
                                    </tr>
                                </thead>
                                <tbody>
                                    {shiftRows.map((sh, idx) => (
                                        <tr key={sh.id}>
                                            <td className="ss-td-num">{shiftOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {sh.shift_number}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-500">
                                                <div>
                                                    {String(sh.opened_at)
                                                        .replace('T', ' ')
                                                        .slice(0, 16)}
                                                </div>
                                                {sh.closed_at && (
                                                    <div className="text-[11px]">
                                                        →{' '}
                                                        {String(sh.closed_at)
                                                            .replace('T', ' ')
                                                            .slice(0, 16)}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money">
                                                {formatCurrency(sh.expected_cash)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money">
                                                {sh.declared_cash !== null
                                                    ? formatCurrency(sh.declared_cash)
                                                    : '-'}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money font-semibold">
                                                {sh.variance !== null
                                                    ? formatCurrency(sh.variance)
                                                    : '-'}
                                            </td>
                                            <td className="py-2.5 pl-3">
                                                <span
                                                    className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                        sh.status === 'verified'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : sh.status === 'closed'
                                                              ? 'bg-amber-100 text-amber-800'
                                                              : 'bg-blue-100 text-blue-800'
                                                    }`}
                                                >
                                                    {statusLabel(sh.status)}
                                                </span>
                                                {sh.verifier && (
                                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                                        {t('staff.shifts.verified_by', {
                                                            name: sh.verifier.name,
                                                        })}
                                                    </div>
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
                                                    title={
                                                        hasShiftFilters
                                                            ? t('staff.shifts.filtered_empty_title')
                                                            : t('staff.shifts.empty_title')
                                                    }
                                                    description={
                                                        hasShiftFilters
                                                            ? t('staff.shifts.filtered_empty_desc')
                                                            : t('staff.shifts.empty_desc')
                                                    }
                                                    action={
                                                        hasShiftFilters
                                                            ? {
                                                                  label: t(
                                                                      'staff.shifts.clear_filters'
                                                                  ),
                                                                  icon: RotateCcw,
                                                                  variant: 'outline',
                                                                  onClick: () => {
                                                                      setShiftSearch('');
                                                                      setShiftStatus('');
                                                                  },
                                                              }
                                                            : canAccessPos
                                                              ? {
                                                                    label: t(
                                                                        'staff.shifts.open_pos_btn'
                                                                    ),
                                                                    icon: ShoppingCart,
                                                                    variant: 'secondary',
                                                                    href: '/staff/pos',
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
                        paginator={shifts}
                        pageName="shifts_page"
                        perPageParam="shifts_per_page"
                        itemLabel={t('staff.shifts.item_shifts')}
                    />
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Receipt}
                        title={t('staff.shifts.receipts_title')}
                        subtitle={t('staff.shifts.receipts_sub')}
                        tone="emerald"
                    />
                    <div className="ss-card-body space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-6">
                                <FieldLabel icon={Search} size="xs">
                                    {t('staff.shifts.col_receipt')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    value={saleSearch}
                                    onChange={(e) => setSaleSearch(e.target.value)}
                                    placeholder={t('staff.shifts.search_sales_placeholder')}
                                    className="ss-input"
                                />
                            </div>
                            <div className="sm:col-span-4">
                                <FieldLabel icon={Filter} size="xs">
                                    {t('staff.shifts.col_status')}
                                </FieldLabel>
                                <PremiumSelect
                                    value={saleStatus}
                                    onChange={setSaleStatus}
                                    options={saleStatusOptions}
                                    placeholder={t('staff.shifts.status_all')}
                                />
                            </div>
                            <div className="sm:col-span-2 flex justify-end">
                                {hasSaleFilters && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSaleSearch('');
                                            setSaleStatus('');
                                        }}
                                        className="ss-btn w-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        {t('staff.shifts.clear_filters')}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.shifts.col_receipt')}</th>
                                        <th>{t('staff.shifts.col_date')}</th>
                                        <th>{t('staff.shifts.col_shift_short')}</th>
                                        <th>{t('staff.shifts.col_status')}</th>
                                        <th className="text-right">
                                            {t('staff.shifts.col_total')}
                                        </th>
                                        <th className="ss-sticky-action-th">
                                            {t('staff.shifts.col_action')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {saleRows.map((s, idx) => (
                                        <tr key={s.id}>
                                            <td className="ss-td-num">{saleOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {s.receipt_number}
                                            </td>
                                            <td className="py-2.5 px-3 text-slate-500">
                                                {String(s.created_at)
                                                    .replace('T', ' ')
                                                    .slice(0, 19)}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono text-slate-600">
                                                {s.shift?.shift_number || '-'}
                                            </td>
                                            <td className="py-2.5 px-3 uppercase font-semibold">
                                                {statusLabel(s.status)}
                                            </td>
                                            <td className="py-2.5 px-3 text-right ss-money font-bold">
                                                {formatCurrency(s.total_amount)}
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'receipt',
                                                            label: t('staff.shifts.view_print'),
                                                            icon: Receipt,
                                                            tone: 'default',
                                                            onClick: () => setSelectedReceipt(s),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {saleRows.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Receipt}
                                                    tone="slate"
                                                    title={
                                                        hasSaleFilters
                                                            ? t('staff.shifts.filtered_empty_title')
                                                            : t('staff.shifts.receipts_empty_title')
                                                    }
                                                    description={
                                                        hasSaleFilters
                                                            ? t('staff.shifts.filtered_empty_desc')
                                                            : t('staff.shifts.receipts_empty_desc')
                                                    }
                                                    action={
                                                        hasSaleFilters
                                                            ? {
                                                                  label: t(
                                                                      'staff.shifts.clear_filters'
                                                                  ),
                                                                  icon: RotateCcw,
                                                                  variant: 'outline',
                                                                  onClick: () => {
                                                                      setSaleSearch('');
                                                                      setSaleStatus('');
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
                    <ServerPagination
                        paginator={sales}
                        pageName="sales_page"
                        perPageParam="sales_per_page"
                        itemLabel={t('staff.shifts.item_receipts')}
                    />
                </div>
            </div>

            <ReceiptModal
                sale={selectedReceipt}
                branding={branding}
                onClose={() => setSelectedReceipt(null)}
            />
        </AppLayout>
    );
}
