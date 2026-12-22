export function CharCounter({ value = '', maxLength, className = '' }) {
    if (!maxLength) return null;

    const current = String(value ?? '').length;
    const ratio = current / maxLength;

    const tone =
        current >= maxLength
            ? 'text-rose-600 font-bold'
            : ratio >= 0.85
              ? 'text-amber-600 font-semibold'
              : 'text-slate-400';

    return (
        <span
            className={`font-mono text-[10px] tabular-nums shrink-0 ${tone} ${className}`}
            aria-live="polite"
        >
            {current}/{maxLength}
        </span>
    );
}

export default function FieldLabel({
    icon: Icon = null,
    children,
    required = false,
    value,
    maxLength,
    htmlFor,
    rightSlot = null,
    size = 'sm',
    className = '',
}) {
    const textSize =
        size === 'md'
            ? 'text-xs sm:text-sm font-medium'
            : size === 'xs'
              ? 'text-[11px] font-medium'
              : 'text-xs font-medium';

    return (
        <div className={`flex items-center justify-between gap-2 mb-1 ${className}`}>
            <label
                htmlFor={htmlFor}
                className={`inline-flex items-center gap-1.5 text-slate-700 min-w-0 ${textSize}`}
            >
                {Icon && <Icon className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                <span className="truncate">{children}</span>
                {required && (
                    <span className="text-rose-500 font-bold leading-none" aria-hidden="true">
                        *
                    </span>
                )}
            </label>

            {(rightSlot || maxLength) && (
                <div className="flex items-center gap-2 shrink-0">
                    {maxLength ? <CharCounter value={value} maxLength={maxLength} /> : null}
                    {rightSlot}
                </div>
            )}
        </div>
    );
}
