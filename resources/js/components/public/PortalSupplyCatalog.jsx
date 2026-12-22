import { PackageSearch, Plus, RotateCcw, Search } from 'lucide-react';
import useClientPagination from '../../hooks/use-client-pagination';
import { ClientPagination } from '../ui/Pagination';
import FieldLabel from '../ui/FieldLabel';
import EmptyState from '../ui/EmptyState';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PortalSupplyCatalog({
    supplies = [],
    supplySearch = '',
    onSearchChange,
    onAddSupply,
}) {
    const { t } = usePreferences();
    const pagination = useClientPagination(supplies, 10, `${supplySearch}|${supplies.length}`);

    const getAvailabilityLabel = (availability) => {
        const key = `portal.avail_${availability}`;
        const translated = t(key);
        return translated === key ? String(availability).replaceAll('_', ' ') : translated;
    };

    return (
        <div className="lg:col-span-2 space-y-4">
            <div className="ss-card p-4">
                <FieldLabel icon={Search}>{t('portal.catalog_search_label')}</FieldLabel>
                <input
                    type="text"
                    value={supplySearch}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={t('portal.catalog_search_placeholder')}
                    className="ss-input"
                />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pagination.paginatedItems.map((item) => (
                    <div
                        key={item.id}
                        className="ss-card p-4 flex items-center justify-between gap-3"
                    >
                        <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">
                                {item.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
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
                                {getAvailabilityLabel(item.availability)}
                            </span>
                        </div>

                        <button
                            type="button"
                            disabled={item.availability === 'out_of_stock'}
                            onClick={() => onAddSupply(item)}
                            className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {t('portal.add_btn')}
                        </button>
                    </div>
                ))}
                {supplies.length === 0 && (
                    <div className="col-span-full ss-card p-6">
                        <EmptyState
                            icon={PackageSearch}
                            tone="amber"
                            title={
                                supplySearch
                                    ? t('portal.catalog_empty_match_title')
                                    : t('portal.catalog_empty_title')
                            }
                            description={
                                supplySearch
                                    ? t('portal.catalog_empty_match_desc')
                                    : t('portal.catalog_empty_desc')
                            }
                            action={
                                supplySearch
                                    ? {
                                          label: t('portal.clear_search'),
                                          icon: RotateCcw,
                                          variant: 'outline',
                                          onClick: () => onSearchChange(''),
                                      }
                                    : null
                            }
                        />
                    </div>
                )}
            </div>

            {supplies.length > 0 && (
                <div className="ss-card overflow-hidden">
                    <ClientPagination
                        pagination={pagination}
                        perPageOptions={[8, 10, 20, 40]}
                        itemLabel={t('portal.item_label_supplies')}
                        compact
                    />
                </div>
            )}
        </div>
    );
}
