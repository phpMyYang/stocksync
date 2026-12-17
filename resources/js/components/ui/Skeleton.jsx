export function Skeleton({ className = '' }) {
    return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function PageSkeleton() {
    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Skeleton className="h-8 w-56" />
                <Skeleton className="h-10 w-36" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                    <Skeleton key={i} className="h-28 w-full" />
                ))}
            </div>
            <Skeleton className="h-72 w-full" />
        </div>
    );
}
