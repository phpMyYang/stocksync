import { router } from '@inertiajs/react';
import { Filter } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';
import FieldLabel from '../../../components/ui/FieldLabel';

export default function RecycleBinIndex({
    items = [],
    retentionDays = 30,
    selectedType = 'all',
    types = [],
}) {
    const itemPagination = useClientPagination(items, 10, `${selectedType}|${items.length}`);

    const changeFilter = (value) => {
        router.get('/admin/recycle-bin', value === 'all' ? {} : { type: value }, {
            preserveState: true,
            replace: true,
        });
    };

    const restoreItem = (item) => {
        router.post(
            `/admin/recycle-bin/${item.type}/${item.id}/restore`,
            {},
            { preserveScroll: true }
        );
    };

    const purgeItem = (item) => {
        if (
            window.confirm(
                `Permanently delete ${item.type_label}: ${item.display_name}? This cannot be undone.`
            )
        ) {
            router.delete(`/admin/recycle-bin/${item.type}/${item.id}`, { preserveScroll: true });
        }
    };

    const purgeExpired = () => {
        router.post('/admin/recycle-bin/purge-expired', {}, { preserveScroll: true });
    };

    return (
        <AppLayout title="Central Recycle Bin & Data Retention">
            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5 flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-wrap items-end gap-3">
                    <div>
                        <FieldLabel icon={Filter}>Record Type Filter</FieldLabel>
                        <select
                            value={selectedType}
                            onChange={(e) => changeFilter(e.target.value)}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            <option value="all">All Record Types</option>
                            {types.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <span className="text-xs text-slate-500 pb-2">
                        Auto-purge retention policy: <strong>{retentionDays} days</strong>
                    </span>
                </div>

                <button
                    type="button"
                    onClick={purgeExpired}
                    className="rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold px-3.5 py-2 cursor-pointer"
                >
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
                                    <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                                        <button
                                            type="button"
                                            onClick={() => restoreItem(item)}
                                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1.5 cursor-pointer"
                                        >
                                            Restore
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => purgeItem(item)}
                                            className="rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold px-2.5 py-1.5 cursor-pointer"
                                        >
                                            Purge Permanently
                                        </button>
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
