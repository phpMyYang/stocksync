export function Skeleton({ className = 'h-4 w-full' }) {
    return <div className={`skeleton-shimmer rounded-md ${className}`} aria-hidden="true" />;
}

export function CardSkeleton() {
    return (
        <div className="rounded-xl bg-white border border-emerald-100 p-4 space-y-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-32" />
            <Skeleton className="h-3 w-40" />
        </div>
    );
}

export function TableSkeleton({ rows = 6 }) {
    return (
        <div className="rounded-xl bg-white border border-emerald-100 p-5 space-y-3">
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-emerald-50">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-7 w-28 rounded-lg" />
            </div>
            {Array.from({ length: rows }).map((_, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-3 items-center py-1">
                    <Skeleton className="col-span-3 h-4" />
                    <Skeleton className="col-span-4 h-4" />
                    <Skeleton className="col-span-3 h-4" />
                    <Skeleton className="col-span-2 h-6 rounded-full" />
                </div>
            ))}
        </div>
    );
}

export function WorkspacePageSkeleton() {
    return (
        <div
            className="space-y-5 print:hidden"
            role="status"
            aria-live="polite"
            aria-label="Loading workspace"
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Skeleton className="h-7 w-56" />
                <div className="flex gap-2">
                    <Skeleton className="h-8 w-28 rounded-lg" />
                    <Skeleton className="h-8 w-32 rounded-lg" />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
                <CardSkeleton />
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Skeleton className="h-9 w-full rounded-lg" />
                <Skeleton className="h-9 w-full rounded-lg" />
                <Skeleton className="h-9 w-full rounded-lg" />
            </div>

            <TableSkeleton rows={6} />
        </div>
    );
}

export function PublicPageSkeleton() {
    return (
        <div
            className="fixed inset-0 z-40 bg-[#f4faf5]/95 backdrop-blur-xs overflow-hidden print:hidden"
            role="status"
            aria-live="polite"
            aria-label="Loading page"
        >
            <div className="h-14 bg-white border-b border-emerald-100 px-6 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <Skeleton className="h-8 w-8 rounded-lg" />
                    <Skeleton className="h-5 w-28" />
                </div>
                <div className="hidden sm:flex items-center gap-3">
                    <Skeleton className="h-6 w-16 rounded-lg" />
                    <Skeleton className="h-6 w-20 rounded-lg" />
                    <Skeleton className="h-8 w-24 rounded-lg" />
                </div>
            </div>

            <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7 space-y-4">
                    <Skeleton className="h-6 w-52 rounded-full" />
                    <Skeleton className="h-10 w-full max-w-lg" />
                    <Skeleton className="h-10 w-4/5 max-w-md" />
                    <Skeleton className="h-4 w-full max-w-md" />
                    <div className="flex gap-3 pt-2">
                        <Skeleton className="h-10 w-40 rounded-xl" />
                        <Skeleton className="h-10 w-44 rounded-xl" />
                    </div>
                </div>
                <div className="lg:col-span-5">
                    <div className="rounded-2xl bg-white border border-emerald-100 p-5 space-y-3 shadow-xs">
                        <Skeleton className="h-8 w-full rounded-lg" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                        <Skeleton className="h-14 w-full rounded-xl" />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Skeleton;
