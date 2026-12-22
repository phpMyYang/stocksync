import { useMemo } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import { Filter, Flame, RotateCcw, Trash2 } from 'lucide-react';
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
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function RecycleBinIndex({
    items = [],
    retentionDays = 30,
    selectedType = 'all',
    types = [],
}) {
    const confirm = useConfirm();
    const itemPagination = useClientPagination(items, 10, `${selectedType}|${items.length}`);
    const pageItems = itemPagination.paginatedItems;
    const selection = useTableSelection(pageItems.map((item) => `${item.type}:${item.id}`));

    const selectedEntries = () =>
        selection.selected.map((key) => {
            const [type, id] = key.split(':');
            return { type, id };
        });

    const bulkRestore = async () => {
        if (selection.selectedCount === 0) return;
        const ok = await confirm({
            title: 'Restore Selected Records?',
            message: 'All selected archived records will be restored back to active tables.',
            confirmLabel: `Restore ${selection.selectedCount} Record(s)`,
            tone: 'emerald',
            details: [{ label: 'Selected Records', value: `${selection.selectedCount} item(s)` }],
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
            title: 'Permanently Purge Selected Records?',
            message:
                'WARNING: Selected records will be permanently erased and cannot be recovered.',
            confirmLabel: `Purge ${selection.selectedCount} Record(s)`,
            tone: 'rose',
            details: [{ label: 'Selected Records', value: `${selection.selectedCount} item(s)` }],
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
            { value: 'all', label: 'All Record Types' },
            ...types.map((t) => ({ value: t.value, label: t.label })),
        ],
        [types]
    );

    const changeFilter = (value) => {
        const next = value || 'all';
        router.get('/admin/recycle-bin', next === 'all' ? {} : { type: next }, {
            preserveState: true,
            replace: true,
        });
    };

    const restoreItem = async (item) => {
        const ok = await confirm({
            title: 'Restore Archived Record?',
            message: 'This record will be restored back to active system tables.',
            confirmLabel: 'Restore Record',
            tone: 'emerald',
            details: [
                { label: 'Type', value: item.type_label },
                { label: 'Record', value: item.display_name },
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
            title: 'Permanently Purge Record?',
            message: 'This permanently erases the record from the database and cannot be undone.',
            confirmLabel: 'Purge Permanently',
            tone: 'rose',
            details: [
                { label: 'Type', value: item.type_label },
                { label: 'Record', value: item.display_name },
            ],
        });
        if (!ok) return;
        router.delete(`/admin/recycle-bin/${item.type}/${item.id}`, { preserveScroll: true });
    };

    const purgeExpired = async () => {
        const ok = await confirm({
            title: 'Purge All Expired Recycle Bin Records?',
            message: `Records older than the ${retentionDays}-day retention policy will be permanently erased.`,
            confirmLabel: 'Run Expired Purge',
            tone: 'rose',
        });
        if (!ok) return;
        router.post('/admin/recycle-bin/purge-expired', {}, { preserveScroll: true });
    };

    return (
        <AppLayout title="Central Recycle Bin & Data Retention">
            <div className="ss-card p-4 mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-end gap-3 flex-1">
                    <div className="w-full sm:w-64">
                        <FieldLabel icon={Filter}>Record Type Filter</FieldLabel>
                        <PremiumSelect
                            searchable
                            value={selectedType}
                            onChange={changeFilter}
                            options={typeOptions}
                            placeholder="All Record Types"
                            searchPlaceholder="Search record type..."
                        />
                    </div>
                    <span className="text-xs text-slate-500 sm:pb-2.5">
                        Auto-purge retention policy: <strong>{retentionDays} days</strong>
                    </span>
                </div>

                <button
                    type="button"
                    onClick={purgeExpired}
                    className="ss-btn border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 shrink-0"
                >
                    <Flame className="h-3.5 w-3.5" />
                    Run Expired Purge Now
                </button>
            </div>

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    <TableSelectionBar
                        count={selection.selectedCount}
                        itemLabel="trashed record(s)"
                        onClear={selection.clear}
                    >
                        <button
                            type="button"
                            onClick={bulkRestore}
                            className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore Selected
                        </button>
                        <button
                            type="button"
                            onClick={bulkPurge}
                            className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            Purge Selected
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
                                            ariaLabel="Select all trashed records on this page"
                                        />
                                    </th>
                                    <th>Type</th>
                                    <th>Record</th>
                                    <th>Deleted At</th>
                                    <th>Scheduled Purge</th>
                                    <th className="ss-sticky-action-th">Actions</th>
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
                                                    ariaLabel={`Select ${item.display_name}`}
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
                                            <td className="py-3 px-3 text-slate-500">
                                                {item.deleted_at}
                                            </td>
                                            <td className="py-3 px-3 text-slate-500">
                                                {item.purge_at}
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'restore',
                                                            label: 'Restore Record',
                                                            icon: RotateCcw,
                                                            tone: 'solidEmerald',
                                                            onClick: () => restoreItem(item),
                                                        },
                                                        {
                                                            key: 'purge',
                                                            label: 'Purge Permanently',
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
                                                    selectedType !== 'all'
                                                        ? 'No archived records for this type'
                                                        : 'Recycle Bin is clean'
                                                }
                                                description={
                                                    selectedType !== 'all'
                                                        ? 'Switch back to All Record Types to view archived items from other modules.'
                                                        : 'Archived products, students, departments, and accounts will appear here before auto-purge.'
                                                }
                                                action={
                                                    selectedType !== 'all'
                                                        ? {
                                                              label: 'Show All Record Types',
                                                              icon: Filter,
                                                              variant: 'outline',
                                                              onClick: () => changeFilter('all'),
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
                    itemLabel="trashed records"
                />
            </div>
        </AppLayout>
    );
}
