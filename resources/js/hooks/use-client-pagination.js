import { useEffect, useMemo, useState } from 'react';

export function useClientPagination(items = [], initialPerPage = 12, resetKey = '') {
    const [page, setPage] = useState(1);
    const [perPage, setPerPageState] = useState(initialPerPage);

    useEffect(() => {
        setPage(1);
    }, [resetKey]);

    const total = items.length;
    const lastPage = Math.max(1, Math.ceil(total / perPage));
    const currentPage = Math.max(1, Math.min(page, lastPage));

    const paginatedItems = useMemo(() => {
        const start = (currentPage - 1) * perPage;
        return items.slice(start, start + perPage);
    }, [items, currentPage, perPage]);

    const from = total === 0 ? 0 : (currentPage - 1) * perPage + 1;
    const to = Math.min(currentPage * perPage, total);

    const setPerPage = (nextSize) => {
        const parsed = Number(nextSize) || initialPerPage;
        setPerPageState(parsed);
        setPage(1);
    };

    return {
        page: currentPage,
        setPage,
        perPage,
        setPerPage,
        total,
        lastPage,
        from,
        to,
        paginatedItems,
    };
}

export default useClientPagination;
