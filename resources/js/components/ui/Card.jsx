import { Link } from '@inertiajs/react';
import { ArrowUpRight } from 'lucide-react';
import { getAdaptiveValueClass } from '../../lib/format';

const HEADER_ICON_TONES = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
    blue: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70',
    violet: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70',
    slate: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/80',
};

const KPI_TONES = {
    emerald: {
        border: 'border-emerald-100/90 hover:border-emerald-300',
        bar: 'from-emerald-500 to-teal-400',
        label: 'text-emerald-700/80',
        value: 'text-emerald-800',
        iconBox:
            'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-600/20',
        watermark: 'text-emerald-600',
    },
    amber: {
        border: 'border-amber-200/90 hover:border-amber-300',
        bar: 'from-amber-500 to-orange-400',
        label: 'text-amber-700',
        value: 'text-amber-700',
        iconBox:
            'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20',
        watermark: 'text-amber-600',
    },
    rose: {
        border: 'border-rose-200/90 hover:border-rose-300',
        bar: 'from-rose-500 to-pink-500',
        label: 'text-rose-700',
        value: 'text-rose-700',
        iconBox:
            'bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-600/20',
        watermark: 'text-rose-600',
    },
    blue: {
        border: 'border-blue-200/90 hover:border-blue-300',
        bar: 'from-blue-500 to-sky-400',
        label: 'text-blue-700',
        value: 'text-blue-800',
        iconBox:
            'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm shadow-blue-600/20',
        watermark: 'text-blue-600',
    },
    violet: {
        border: 'border-violet-200/90 hover:border-violet-300',
        bar: 'from-violet-500 to-purple-500',
        label: 'text-violet-700',
        value: 'text-violet-800',
        iconBox:
            'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-600/20',
        watermark: 'text-violet-600',
    },
    slate: {
        border: 'border-emerald-100/90 hover:border-emerald-200',
        bar: 'from-slate-600 to-slate-400',
        label: 'text-slate-500',
        value: 'text-slate-900',
        iconBox:
            'bg-gradient-to-br from-slate-700 to-slate-800 text-white shadow-sm shadow-slate-800/15',
        watermark: 'text-slate-700',
    },
};

export function CardHeader({
    icon: Icon,
    title,
    subtitle = '',
    tone = 'emerald',
    action = null,
    compact = false,
    bordered = true,
    className = '',
}) {
    const iconTone = HEADER_ICON_TONES[tone] || HEADER_ICON_TONES.emerald;
    const titleTooltip = typeof title === 'string' ? title : undefined;
    const subtitleTooltip = typeof subtitle === 'string' && subtitle ? subtitle : undefined;

    return (
        <div
            className={`flex flex-wrap items-center justify-between gap-3 ${
                bordered
                    ? 'ss-card-header'
                    : compact
                      ? 'mb-3'
                      : 'pb-3.5 mb-4 border-b border-emerald-100/80'
            } ${className}`}
        >
            <div className="flex items-center gap-3 min-w-0 flex-1">
                {Icon && (
                    <span
                        className={`inline-flex shrink-0 items-center justify-center rounded-xl ${
                            compact ? 'h-8 w-8' : 'h-9 w-9'
                        } ${iconTone}`}
                    >
                        <Icon className={compact ? 'h-4 w-4' : 'h-4.5 w-4.5'} />
                    </span>
                )}
                <div className="min-w-0 flex-1">
                    <h2
                        title={titleTooltip}
                        className={`font-bold text-slate-900 leading-tight truncate ${
                            compact ? 'text-sm' : 'text-base'
                        }`}
                    >
                        {title}
                    </h2>
                    {subtitle && (
                        <p
                            title={subtitleTooltip}
                            className="text-xs text-slate-500 mt-0.5 leading-snug line-clamp-2 break-words"
                        >
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {action && (
                <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
                    {action}
                </div>
            )}
        </div>
    );
}

export function KpiCard({
    icon: Icon,
    label,
    value,
    fullValue = null,
    subtitle = '',
    fullSubtitle = null,
    tone = 'emerald',
    href = null,
    badge = null,
    children = null,
    valueClassName = '',
    className = '',
}) {
    const palette = KPI_TONES[tone] || KPI_TONES.emerald;
    const displayValue = value !== undefined && value !== null ? String(value) : null;
    const valueTooltip = fullValue !== null ? String(fullValue) : displayValue || undefined;
    const subtitleTooltip = fullSubtitle || (typeof subtitle === 'string' ? subtitle : undefined);
    const adaptiveSize = getAdaptiveValueClass(displayValue);

    const inner = (
        <>
            <div className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${palette.bar}`} />
            {Icon && (
                <Icon
                    aria-hidden="true"
                    className={`pointer-events-none absolute -right-3 -bottom-3 h-20 w-20 opacity-[0.06] ${palette.watermark}`}
                />
            )}
            <div className="relative flex items-start justify-between gap-3 min-w-0">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <p
                            title={typeof label === 'string' ? label : undefined}
                            className={`text-[11px] font-bold uppercase tracking-wider truncate ${palette.label}`}
                        >
                            {label}
                        </p>
                        {badge}
                    </div>
                    {displayValue !== null && (
                        <p
                            title={valueTooltip}
                            className={`${adaptiveSize} font-extrabold font-mono tabular-nums tracking-tight mt-1.5 leading-tight truncate ${palette.value} ${valueClassName}`}
                        >
                            {displayValue}
                        </p>
                    )}
                    {children}
                    {subtitle && (
                        <p
                            title={subtitleTooltip}
                            className="text-[11px] text-slate-500 mt-2 flex items-center gap-1 leading-snug min-w-0"
                        >
                            <span className="truncate">{subtitle}</span>
                            {href && <ArrowUpRight className="h-3 w-3 shrink-0 opacity-70" />}
                        </p>
                    )}
                </div>
                {Icon && (
                    <span
                        className={`inline-flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl ${palette.iconBox}`}
                    >
                        <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    </span>
                )}
            </div>
        </>
    );

    const cardClasses = `ss-kpi-card ${palette.border} ${className}`;

    if (href) {
        return (
            <Link href={href} className={`block group ${cardClasses}`}>
                {inner}
            </Link>
        );
    }

    return <div className={cardClasses}>{inner}</div>;
}
