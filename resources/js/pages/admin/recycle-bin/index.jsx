import { useMemo } from 'react';
import { router } from '@inertiajs/react';
import { Filter, Flame, RotateCcw, Trash2 } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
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
            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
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

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 uppercase text-slate-500">
                                <th className="py-2.5 pr-3">Type</th>
                                <th className="py-2.5 px-3">Record</th>
                                <th className="py-2.5 px-3">Deleted At</th>
                                <th className="py-2.5 px-3">Scheduled Purge</th>
                                <th className="py-2.5 pl-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {itemPagination.paginatedItems.map((item) => (
                                <tr
                                    key={`${item.type}-${item.id}`}
                                    className="border-t border-slate-100"
                                >
                                    <td className="py-3 pr-3">
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                                            {item.type_label}
                                        </span>
                                    </td>
                                    <td className="py-3 px-3 font-semibold text-slate-900">
                                        {item.display_name}
                                    </td>
                                    <td className="py-3 px-3 text-slate-500">{item.deleted_at}</td>
                                    <td className="py-3 px-3 text-slate-500">{item.purge_at}</td>
                                    <td className="py-3 pl-3 text-right whitespace-nowrap">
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
                            ))}
                            {items.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="py-6 text-center text-sm text-slate-500"
                                    >
                                        Recycle Bin is currently empty.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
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
