import { router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import PremiumSelect from './PremiumSelect';
import { usePreferences } from '../../contexts/PreferencesContext';

function buildPageWindow(current, last) {
    if (last <= 7) {
        return Array.from({ length: last }, (_, idx) => idx + 1);
    }

    const pages = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);

    if (start > 2) pages.push('ellipsis-left');
    for (let p = start; p <= end; p += 1) {
        pages.push(p);
    }
    if (end < last - 1) pages.push('ellipsis-right');
    pages.push(last);

    return pages;
}

function normalizePaginator(paginator) {
    if (!paginator || Array.isArray(paginator)) {
        return null;
    }

    const source = paginator.meta || paginator;
    const currentPage = Number(source.current_page || 1);
    const lastPage = Number(source.last_page || 1);
    const perPage = Number(source.per_page || 10);
    const total = Number(
        source.total ?? (Array.isArray(paginator.data) ? paginator.data.length : 0)
    );
    const from = Number(source.from ?? (total > 0 ? (currentPage - 1) * perPage + 1 : 0));
    const to = Number(source.to ?? Math.min(currentPage * perPage, total));

    return { currentPage, lastPage, perPage, total, from, to };
}

function PaginationBar({
    currentPage,
    lastPage,
    perPage,
    total,
    from,
    to,
    perPageOptions = [10, 15, 25, 50],
    itemLabel = 'records',
    onPageChange,
    onPerPageChange,
    compact = false,
}) {
    if (total === 0) return null;

    const { t } = usePreferences();
    const pages = buildPageWindow(currentPage, lastPage);
    const selectOptions = perPageOptions.map((opt) => ({
        value: String(opt),
        label: String(opt),
    }));

    return (
        <div
            className={`print:hidden flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-emerald-100 bg-[#f4faf5]/50 ${
                compact ? 'px-3 py-2.5' : 'px-4 py-3'
            } rounded-b-xl text-xs`}
        >
            <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 text-slate-600">
                {onPerPageChange && perPageOptions.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 text-slate-500">
                        <span>Show</span>
                        <div className="w-[74px]">
                            <PremiumSelect
                                size="sm"
                                searchable={false}
                                value={String(perPage)}
                                onChange={(val) => onPerPageChange(Number(val))}
                                options={selectOptions}
                                ariaLabel={`Items per page (${itemLabel})`}
                            />
                        </div>
                    </div>
                )}

                <span>
                    {t('pagination.showing')} <strong className="text-slate-900">{from}</strong>–
                    <strong className="text-slate-900">{to}</strong> {t('pagination.of')}{' '}
                    <strong className="text-slate-900">{total}</strong> {itemLabel}
                </span>
            </div>

            {lastPage > 1 && (
                <nav
                    className="flex items-center justify-center sm:justify-end gap-1"
                    aria-label="Pagination"
                >
                    <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => onPageChange(1)}
                        title="First page"
                        aria-label="First page"
                        className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                        <ChevronsLeft className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => onPageChange(currentPage - 1)}
                        title="Previous page"
                        aria-label="Previous page"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition cursor-pointer"
                    >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span className="sm:hidden">{t('pagination.prev')}</span>
                    </button>

                    <div className="hidden sm:flex items-center gap-1">
                        {pages.map((entry) =>
                            typeof entry === 'string' ? (
                                <span key={entry} className="px-1.5 text-slate-400 select-none">
                                    …
                                </span>
                            ) : (
                                <button
                                    key={entry}
                                    type="button"
                                    onClick={() => onPageChange(entry)}
                                    aria-current={entry === currentPage ? 'page' : undefined}
                                    className={`min-w-[32px] h-8 px-2 rounded-lg font-semibold transition cursor-pointer ${
                                        entry === currentPage
                                            ? 'bg-emerald-600 text-white shadow-2xs'
                                            : 'border border-emerald-200/80 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                    }`}
                                >
                                    {entry}
                                </button>
                            )
                        )}
                    </div>

                    <span className="sm:hidden px-2 font-semibold text-slate-700">
                        {currentPage} / {lastPage}
                    </span>

                    <button
                        type="button"
                        disabled={currentPage >= lastPage}
                        onClick={() => onPageChange(currentPage + 1)}
                        title="Next page"
                        aria-label="Next page"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition cursor-pointer"
                    >
                        <span className="sm:hidden">{t('pagination.next')}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        disabled={currentPage >= lastPage}
                        onClick={() => onPageChange(lastPage)}
                        title="Last page"
                        aria-label="Last page"
                        className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-white text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                        <ChevronsRight className="h-3.5 w-3.5" />
                    </button>
                </nav>
            )}
        </div>
    );
}

export function ServerPagination({
    paginator,
    pageName = 'page',
    perPageParam = 'per_page',
    perPageOptions = [10, 15, 25, 50],
    itemLabel = 'records',
    only = null,
    compact = false,
}) {
    const meta = normalizePaginator(paginator);
    if (!meta) return null;

    const visitWithParams = (nextPage, nextPerPage = null) => {
        const url = new URL(window.location.href);
        url.searchParams.set(pageName, String(nextPage));
        if (nextPerPage !== null) {
            url.searchParams.set(perPageParam, String(nextPerPage));
        }

        const options = {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        };
        if (Array.isArray(only) && only.length > 0) {
            options.only = only;
        }

        router.get(`${url.pathname}${url.search}`, {}, options);
    };

    return (
        <PaginationBar
            currentPage={meta.currentPage}
            lastPage={meta.lastPage}
            perPage={meta.perPage}
            total={meta.total}
            from={meta.from}
            to={meta.to}
            perPageOptions={perPageOptions}
            itemLabel={itemLabel}
            compact={compact}
            onPageChange={(nextPage) => visitWithParams(nextPage)}
            onPerPageChange={(nextSize) => visitWithParams(1, nextSize)}
        />
    );
}

export function ClientPagination({
    pagination,
    perPageOptions = [8, 12, 24, 48],
    itemLabel = 'items',
    compact = false,
}) {
    if (!pagination) return null;

    return (
        <PaginationBar
            currentPage={pagination.page}
            lastPage={pagination.lastPage}
            perPage={pagination.perPage}
            total={pagination.total}
            from={pagination.from}
            to={pagination.to}
            perPageOptions={perPageOptions}
            itemLabel={itemLabel}
            compact={compact}
            onPageChange={pagination.setPage}
            onPerPageChange={pagination.setPerPage}
        />
    );
}

export default ServerPagination;
