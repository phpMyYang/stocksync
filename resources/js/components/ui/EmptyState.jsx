import { Link } from '@inertiajs/react';
import { Inbox } from 'lucide-react';

const ICON_TONES = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80',
    blue: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80',
    violet: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/80',
    slate: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200/80',
};

const ACTION_STYLES = {
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs',
    secondary: 'border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800',
    outline: 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700',
    amber: 'border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900',
};

export default function EmptyState({
    icon: Icon = Inbox,
    title = 'Nothing to show here yet',
    description = '',
    tone = 'slate',
    compact = false,
    action = null,
    className = '',
}) {
    const iconTone = ICON_TONES[tone] || ICON_TONES.slate;
    const ActionIcon = action?.icon || null;
    const actionBtnClass = `ss-btn-sm ${ACTION_STYLES[action?.variant || 'secondary']}`;

    return (
        <div
            className={`flex flex-col items-center justify-center text-center ${
                compact ? 'py-5 px-3' : 'py-8 px-4'
            } ${className}`}
        >
            <span
                className={`inline-flex items-center justify-center rounded-2xl ${
                    compact ? 'h-10 w-10 mb-2.5' : 'h-12 w-12 mb-3'
                } ${iconTone}`}
            >
                <Icon className={compact ? 'h-5 w-5' : 'h-6 w-6'} />
            </span>

            <p
                className={`font-bold text-slate-800 leading-snug ${
                    compact ? 'text-xs' : 'text-sm'
                }`}
            >
                {title}
            </p>

            {description && (
                <p
                    className={`text-slate-500 mt-1 leading-relaxed max-w-md ${
                        compact ? 'text-[11px]' : 'text-xs'
                    }`}
                >
                    {description}
                </p>
            )}

            {action && (
                <div className={compact ? 'mt-3' : 'mt-4'}>
                    {action.href ? (
                        <Link href={action.href} className={actionBtnClass}>
                            {ActionIcon && <ActionIcon className="h-3.5 w-3.5" />}
                            {action.label}
                        </Link>
                    ) : (
                        <button
                            type="button"
                            disabled={action.disabled}
                            onClick={action.onClick}
                            className={actionBtnClass}
                        >
                            {ActionIcon && <ActionIcon className="h-3.5 w-3.5" />}
                            {action.label}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
