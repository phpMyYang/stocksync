import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { Filter, Flame, RotateCcw, Search, Trash2 } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import {
    TableCheckbox,
    TableSelectionBar,
    useTableSelection,
} from '../../../components/ui/TableUtils';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';
import { formatDate, formatDateTime } from '../../../lib/format';

export default function RecycleBinIndex({
    items = [],
    totalCount = 0,
    isCapped = false,
    retentionDays = 30,
    selectedType = 'all',
    search: initialSearch = '',
    types = [],
}) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const [search, setSearch] = useState(initialSearch || '');
    const firstRender = useRef(true);

    const itemPagination = useClientPagination(
        items,
        10,
        `${selectedType}|${initialSearch}|${items.length}`
    );
    const pageItems = itemPagination.paginatedItems;
    const selection = useTableSelection(pageItems.map((item) => `${item.type}:${item.id}`));

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                '/admin/recycle-bin',
                {
                    type: selectedType !== 'all' ? selectedType : undefined,
                    search: search || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search, selectedType]);

    const selectedEntries = () =>
        selection.selected.map((key) => {
            const [type, id] = key.split(':');
            return { type, id };
        });

    const bulkRestore = async () => {
        if (selection.selectedCount === 0) return;
        const ok = await confirm({
            title: t('admin.bin.confirm_bulk_restore_title'),
            message: t('admin.bin.confirm_bulk_restore_msg'),
            confirmLabel: t('admin.bin.confirm_bulk_restore_btn', {
                count: selection.selectedCount,
            }),
            tone: 'emerald',
            details: [
                {
                    label: t('head.stu.selected_records'),
                    value: t('staff.free.total_units_val', { count: selection.selectedCount }),
                },
            ],
        });
        if (!ok) return;
        router.post(
            '/admin/recycle-bin/bulk-restore',
            { items: selectedEntries() },
            { preserveScroll: true, onSuccess: () => selection.clear() }
        );
    };

    const bulkPurge = async () => {
        if (selection.selectedCount === 0) return;
        const ok = await confirm({
            title: t('admin.bin.confirm_bulk_purge_title'),
            message: t('admin.bin.confirm_bulk_purge_msg'),
            confirmLabel: t('admin.bin.confirm_bulk_purge_btn', {
                count: selection.selectedCount,
            }),
            tone: 'rose',
            details: [
                {
                    label: t('head.stu.selected_records'),
                    value: t('staff.free.total_units_val', { count: selection.selectedCount }),
                },
            ],
        });
        if (!ok) return;
        router.post(
            '/admin/recycle-bin/bulk-purge',
            { items: selectedEntries() },
            { preserveScroll: true, onSuccess: () => selection.clear() }
        );
    };

    const typeOptions = useMemo(
        () => [
            { value: 'all', label: t('admin.bin.all_types') },
            ...types.map((item) => ({ value: item.value, label: item.label })),
        ],
        [types, t]
    );

    const changeFilter = (value) => {
        const next = value || 'all';
        router.get(
            '/admin/recycle-bin',
            {
                type: next !== 'all' ? next : undefined,
                search: search || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const restoreItem = async (item) => {
        const ok = await confirm({
            title: t('admin.bin.confirm_restore_title'),
            message: t('admin.bin.confirm_restore_msg'),
            confirmLabel: t('admin.bin.restore_action'),
            tone: 'emerald',
            details: [
                { label: t('head.prod.col_type'), value: item.type_label },
                { label: t('admin.bin.col_record'), value: item.display_name },
            ],
        });
        if (!ok) return;
        router.post(
            `/admin/recycle-bin/${item.type}/${item.id}/restore`,
            {},
            { preserveScroll: true }
        );
    };

    const purgeItem = async (item) => {
        const ok = await confirm({
            title: t('admin.bin.confirm_purge_title'),
            message: t('admin.bin.confirm_purge_msg'),
            confirmLabel: t('admin.bin.purge_action'),
            tone: 'rose',
            details: [
                { label: t('head.prod.col_type'), value: item.type_label },
                { label: t('admin.bin.col_record'), value: item.display_name },
            ],
        });
        if (!ok) return;
        router.delete(`/admin/recycle-bin/${item.type}/${item.id}`, { preserveScroll: true });
    };

    const purgeExpired = async () => {
        const ok = await confirm({
            title: t('admin.bin.confirm_expired_title'),
            message: t('admin.bin.confirm_expired_msg', { days: retentionDays }),
            confirmLabel: t('admin.bin.confirm_expired_btn'),
            tone: 'rose',
        });
        if (!ok) return;
        router.post('/admin/recycle-bin/purge-expired', {}, { preserveScroll: true });
    };

    const hasFilters = selectedType !== 'all' || Boolean(search);

    return (
        <AppLayout title="Central Recycle Bin & Data Retention">
            <div className="ss-card p-4 mb-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-end">
                    <div>
                        <FieldLabel icon={Search}>{t('admin.bin.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('admin.bin.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Filter}>{t('admin.bin.filter_label')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            value={selectedType}
                            onChange={changeFilter}
                            options={typeOptions}
                            placeholder={t('admin.bin.all_types')}
                            searchPlaceholder={t('admin.bin.filter_search')}
                        />
                    </div>
                    <div className="flex flex-wrap items-center sm:justify-end gap-2">
                        <button
                            type="button"
                            onClick={purgeExpired}
                            className="ss-btn border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900"
                        >
                            <Flame className="h-3.5 w-3.5" />
                            {t('admin.bin.purge_expired_btn')}
                        </button>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span>
                        {t('admin.bin.retention_note')}{' '}
                        <strong>{t('admin.set.days_val', { count: retentionDays })}</strong>
                    </span>
                    <span className="font-semibold text-slate-700">
                        {t('admin.bin.total_badge', { count: totalCount })}
                    </span>
                </div>

                {isCapped && (
                    <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                        {t('admin.bin.capped_notice', {
                            shown: items.length,
                            total: totalCount,
                        })}
                    </p>
                )}
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={Trash2}
                    title={t('admin.bin.table_title')}
                    subtitle={t('admin.bin.table_sub')}
                    tone="rose"
                />
                <div className="ss-card-body">
                    <TableSelectionBar
                        count={selection.selectedCount}
                        itemLabel={t('admin.bin.item_selected', { count: selection.selectedCount })}
                        onClear={selection.clear}
                    >
                        <button
                            type="button"
                            onClick={bulkRestore}
                            className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            {t('admin.bin.restore_selected')}
                        </button>
                        <button
                            type="button"
                            onClick={bulkPurge}
                            className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            {t('admin.bin.purge_selected')}
                        </button>
                    </TableSelectionBar>

                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[680px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-check">
                                        <TableCheckbox
                                            checked={selection.allSelected}
                                            indeterminate={selection.someSelected}
                                            disabled={pageItems.length === 0}
                                            onChange={selection.toggleAll}
                                            ariaLabel={t('admin.bin.select_all_aria')}
                                        />
                                    </th>
                                    <th>{t('head.prod.col_type')}</th>
                                    <th>{t('admin.bin.col_record')}</th>
                                    <th>{t('admin.bin.col_deleted')}</th>
                                    <th>{t('admin.bin.col_purge')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {pageItems.map((item) => {
                                    const rowKey = `${item.type}:${item.id}`;
                                    const checked = selection.isSelected(rowKey);
                                    return (
                                        <tr
                                            key={rowKey}
                                            className={checked ? 'ss-row-selected' : ''}
                                        >
                                            <td className="ss-td-check">
                                                <TableCheckbox
                                                    checked={checked}
                                                    onChange={() => selection.toggle(rowKey)}
                                                    ariaLabel={t('head.prod.select_one_aria', {
                                                        name: item.display_name,
                                                    })}
                                                />
                                            </td>
                                            <td className="py-3 pr-3">
                                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                                                    {item.type_label}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 font-semibold text-slate-900">
                                                {item.display_name}
                                            </td>
                                            <td className="py-3 px-3 text-slate-500 ss-td-nowrap">
                                                {formatDateTime(item.deleted_at, { seconds: true })}
                                            </td>
                                            <td className="py-3 px-3 text-slate-500 ss-td-nowrap">
                                                {formatDate(item.purge_at)}
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'restore',
                                                            label: t('admin.bin.restore_action'),
                                                            icon: RotateCcw,
                                                            tone: 'solidEmerald',
                                                            onClick: () => restoreItem(item),
                                                        },
                                                        {
                                                            key: 'purge',
                                                            label: t('admin.bin.purge_action'),
                                                            icon: Trash2,
                                                            tone: 'rose',
                                                            onClick: () => purgeItem(item),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}
                                {items.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="ss-td-empty">
                                            <EmptyState
                                                icon={Trash2}
                                                tone="emerald"
                                                title={
                                                    hasFilters
                                                        ? t('admin.bin.empty_filtered_title')
                                                        : t('admin.bin.empty_title')
                                                }
                                                description={
                                                    hasFilters
                                                        ? t('admin.bin.empty_filtered_desc')
                                                        : t('admin.bin.empty_desc')
                                                }
                                                action={
                                                    hasFilters
                                                        ? {
                                                              label: t('head.prod.reset_filters'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  router.get(
                                                                      '/admin/recycle-bin',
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
                <ClientPagination
                    pagination={itemPagination}
                    perPageOptions={[10, 15, 25, 50]}
                    itemLabel={t('admin.bin.item_label')}
                />
            </div>
        </AppLayout>
    );
}
