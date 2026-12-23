import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';

const INLINE_TONES = {
    default: 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300',
    blue: 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:border-blue-300',
    emerald:
        'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-300',
    solidEmerald: 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xs',
    amber: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:border-amber-300',
    rose: 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:border-rose-300',
    solidRose: 'border-rose-600 bg-rose-600 text-white hover:bg-rose-700 shadow-2xs',
};

const MENU_TONES = {
    default: 'text-slate-700 hover:bg-slate-50 hover:text-slate-900',
    blue: 'text-blue-700 hover:bg-blue-50',
    emerald: 'text-emerald-800 hover:bg-emerald-50',
    solidEmerald: 'text-emerald-800 hover:bg-emerald-50',
    amber: 'text-amber-800 hover:bg-amber-50',
    rose: 'text-rose-700 hover:bg-rose-50',
    solidRose: 'text-rose-700 hover:bg-rose-50',
};

const MENU_ICON_TONES = {
    default: 'text-slate-500',
    blue: 'text-blue-600',
    emerald: 'text-emerald-600',
    solidEmerald: 'text-emerald-600',
    amber: 'text-amber-600',
    rose: 'text-rose-600',
    solidRose: 'text-rose-600',
};

export default function ActionButtons({
    actions = [],
    maxInline = 3,
    align = 'right',
    className = '',
}) {
    const visibleActions = actions.filter((a) => a && !a.hidden);
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0, flipUp: false });
    const triggerRef = useRef(null);
    const menuRef = useRef(null);

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const menuWidth = 196;
        const estimatedHeight = Math.min(260, visibleActions.length * 38 + 16);
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const flipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

        setCoords({
            top: flipUp ? rect.top - 6 : rect.bottom + 6,
            left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
            flipUp,
        });
    }, [visibleActions.length]);

    useEffect(() => {
        if (!open) return;
        updatePosition();

        const handleOutside = (e) => {
            if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) {
                return;
            }
            setOpen(false);
        };

        const handleKey = (e) => {
            if (e.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', updatePosition, true);
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleKey);

        return () => {
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', updatePosition, true);
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open, updatePosition]);

    if (visibleActions.length === 0) return null;

    const justifyClass = align === 'left' ? 'justify-start' : 'justify-end';

    if (visibleActions.length <= maxInline) {
        return (
            <div className={`inline-flex items-center gap-1.5 ${justifyClass} ${className}`}>
                {visibleActions.map((action, idx) => {
                    const Icon = action.icon;
                    const toneClass =
                        INLINE_TONES[action.tone || 'default'] || INLINE_TONES.default;
                    return (
                        <button
                            key={action.key || action.label || idx}
                            type="button"
                            disabled={action.disabled}
                            onClick={action.onClick}
                            title={action.title || action.label}
                            aria-label={action.label}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${toneClass}`}
                        >
                            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                    );
                })}
            </div>
        );
    }

    return (
        <div className={`inline-flex items-center ${justifyClass} ${className}`}>
            <button
                ref={triggerRef}
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-label="More actions"
                title="More actions"
                onClick={() => setOpen((prev) => !prev)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer ${
                    open
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700'
                }`}
            >
                <MoreVertical className="h-4 w-4" />
            </button>

            {open &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="menu"
                        style={{
                            position: 'fixed',
                            top: coords.top,
                            left: coords.left,
                            width: 196,
                            transform: coords.flipUp ? 'translateY(-100%)' : undefined,
                            zIndex: 9999,
                        }}
                        className="rounded-xl border border-emerald-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 space-y-0.5"
                    >
                        {visibleActions.map((action, idx) => {
                            const Icon = action.icon;
                            const tone = action.tone || 'default';
                            const itemTone = MENU_TONES[tone] || MENU_TONES.default;
                            const iconTone = MENU_ICON_TONES[tone] || MENU_ICON_TONES.default;

                            return (
                                <button
                                    key={action.key || action.label || idx}
                                    type="button"
                                    role="menuitem"
                                    disabled={action.disabled}
                                    onClick={() => {
                                        setOpen(false);
                                        action.onClick?.();
                                    }}
                                    className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${itemTone}`}
                                >
                                    {Icon && (
                                        <Icon className={`h-3.5 w-3.5 shrink-0 ${iconTone}`} />
                                    )}
                                    <span className="truncate">{action.label}</span>
                                </button>
                            );
                        })}
                    </div>,
                    document.body
                )}
        </div>
    );
}
