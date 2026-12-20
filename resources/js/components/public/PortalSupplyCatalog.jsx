import { Search } from 'lucide-react';
import useClientPagination from '../../hooks/use-client-pagination';
import { ClientPagination } from '../ui/Pagination';
import FieldLabel from '../ui/FieldLabel';

export default function PortalSupplyCatalog({
    supplies = [],
    supplySearch = '',
    onSearchChange,
    onAddSupply,
}) {
    const pagination = useClientPagination(supplies, 10, `${supplySearch}|${supplies.length}`);

    return (
        <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl bg-white border border-emerald-100 p-4">
                <FieldLabel icon={Search}>Search Available Office Supplies</FieldLabel>
                <input
                    type="text"
                    value={supplySearch}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Type supply name or category..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pagination.paginatedItems.map((item) => (
                    <div
                        key={item.id}
                        className="rounded-xl bg-white border border-emerald-100 p-4 flex items-center justify-between gap-3"
                    >
                        <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">
                                {item.name}
                            </p>
                            <p className="text-xs text-slate-500">
                                {item.category} · {item.unit_of_measure}
                            </p>
                            <span
                                className={`inline-block mt-1.5 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                    item.availability === 'available'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : item.availability === 'limited'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-rose-100 text-rose-700'
                                }`}
                            >
                                {item.availability.replaceAll('_', ' ')}
                            </span>
                        </div>

                        <button
                            type="button"
                            disabled={item.availability === 'out_of_stock'}
                            onClick={() => onAddSupply(item)}
                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold px-3 py-1.5 shrink-0 cursor-pointer"
                        >
                            + Add
                        </button>
                    </div>
                ))}
                {supplies.length === 0 && (
                    <div className="col-span-full rounded-xl bg-white border border-emerald-100 p-8 text-center text-sm text-slate-500">
                        No office supplies found.
                    </div>
                )}
            </div>

            {supplies.length > 0 && (
                <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                    <ClientPagination
                        pagination={pagination}
                        perPageOptions={[8, 10, 20, 40]}
                        itemLabel="supplies"
                        compact
                    />
                </div>
            )}
        </div>
    );
}
