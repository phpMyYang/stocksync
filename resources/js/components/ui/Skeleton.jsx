export function Skeleton({ className = 'h-4 w-full' }) {
    return <div className={`animate-pulse rounded-md bg-emerald-100/80 ${className}`} />;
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

export function TableSkeleton({ rows = 5 }) {
    return (
        <div className="rounded-xl bg-white border border-emerald-100 p-5 space-y-3">
            <Skeleton className="h-4 w-48" />
            {Array.from({ length: rows }).map((_, idx) => (
                <Skeleton key={idx} className="h-9 w-full" />
            ))}
        </div>
    );
}

export default Skeleton;
