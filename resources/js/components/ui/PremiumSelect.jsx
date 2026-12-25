import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';

function normalizeOption(opt) {
    if (opt && typeof opt === 'object') {
        return {
            value: String(opt.value ?? ''),
            label: String(opt.label ?? opt.value ?? ''),
            sublabel: opt.sublabel ? String(opt.sublabel) : '',
            badge: opt.badge ? String(opt.badge) : '',
            keywords: opt.keywords ? String(opt.keywords) : '',
            disabled: Boolean(opt.disabled),
        };
    }
    return {
        value: String(opt ?? ''),
        label: String(opt ?? ''),
        sublabel: '',
        badge: '',
        keywords: '',
        disabled: false,
    };
}

export default function PremiumSelect({
    value = '',
    onChange,
    options = [],
    placeholder = 'Select an option...',
    searchPlaceholder = 'Search options...',
    emptyMessage = 'No matching options found.',
    searchable = 'auto',
    clearable = false,
    required = false,
    disabled = false,
    size = 'md',
    className = '',
    id,
    ariaLabel,
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [activeIdx, setActiveIdx] = useState(-1);
    const [coords, setCoords] = useState({ top: 0, left: 0, width: 220, flipUp: false });

    const triggerRef = useRef(null);
    const menuRef = useRef(null);
    const searchRef = useRef(null);

    const normalized = useMemo(() => options.map(normalizeOption), [options]);
    const stringValue = value === null || value === undefined ? '' : String(value);
    const selectedOption = useMemo(
        () => normalized.find((o) => o.value === stringValue) || null,
        [normalized, stringValue]
    );

    const isSearchable = searchable === 'auto' ? normalized.length >= 6 : Boolean(searchable);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!isSearchable || !q) return normalized;
        return normalized.filter((o) =>
            `${o.label} ${o.sublabel} ${o.badge} ${o.keywords}`.toLowerCase().includes(q)
        );
    }, [normalized, query, isSearchable]);

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const estimatedHeight = isSearchable ? 300 : 240;
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const flipUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

        setCoords({
            top: flipUp ? rect.top - 6 : rect.bottom + 6,
            left: Math.max(
                8,
                Math.min(rect.left, window.innerWidth - Math.max(rect.width, 200) - 8)
            ),
            width: Math.max(rect.width, size === 'sm' ? 140 : 200),
            flipUp,
        });
    }, [isSearchable, size]);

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

    useEffect(() => {
        if (open) {
            setQuery('');
            const idx = normalized.findIndex((o) => o.value === stringValue);
            setActiveIdx(idx >= 0 ? idx : 0);
            if (isSearchable) {
                setTimeout(() => searchRef.current?.focus(), 10);
            }
        }
    }, [open, isSearchable, normalized, stringValue]);

    const selectOption = (opt) => {
        if (!opt || opt.disabled) return;
        onChange?.(opt.value);
        setOpen(false);
        triggerRef.current?.focus();
    };

    const handleTriggerKeyDown = (e) => {
        if (disabled) return;
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
            e.preventDefault();
            setOpen(true);
        }
    };

    const handleMenuKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((prev) => (prev + 1) % Math.max(1, filtered.length));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx(
                (prev) => (prev - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length)
            );
        } else if (e.key === 'Enter' && filtered[activeIdx]) {
            e.preventDefault();
            selectOption(filtered[activeIdx]);
        }
    };

    const triggerHeight =
        size === 'sm' ? 'h-8 px-2.5 text-xs rounded-lg' : 'h-10 px-3.5 text-sm rounded-xl';

    return (
        <div className={`relative w-full ${className}`}>
            <input
                type="text"
                tabIndex={-1}
                aria-hidden="true"
                disabled={disabled}
                required={required}
                value={stringValue}
                onChange={() => {}}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
            />

            <button
                ref={triggerRef}
                id={id}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={ariaLabel}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                onKeyDown={handleTriggerKeyDown}
                className={`w-full flex items-center justify-between gap-2 border bg-white text-left shadow-2xs transition cursor-pointer disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed ${triggerHeight} ${
                    open
                        ? 'border-emerald-500 ring-2 ring-emerald-100'
                        : 'border-slate-200 hover:border-emerald-300'
                }`}
            >
                <span className="min-w-0 flex-1 truncate">
                    {selectedOption ? (
                        <span className="font-medium text-slate-900">{selectedOption.label}</span>
                    ) : (
                        <span className="text-slate-400">{placeholder}</span>
                    )}
                </span>

                <span className="flex items-center gap-1 shrink-0">
                    {clearable && stringValue !== '' && !disabled && (
                        <span
                            role="button"
                            tabIndex={-1}
                            title="Clear selection"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange?.('');
                            }}
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X className="h-3 w-3" />
                        </span>
                    )}
                    <ChevronDown
                        className={`h-4 w-4 text-slate-400 transition-transform duration-150 ${
                            open ? 'rotate-180 text-emerald-600' : ''
                        }`}
                    />
                </span>
            </button>

            {open &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        ref={menuRef}
                        role="listbox"
                        onKeyDown={handleMenuKeyDown}
                        style={{
                            position: 'fixed',
                            top: coords.top,
                            left: coords.left,
                            width: coords.width,
                            transform: coords.flipUp ? 'translateY(-100%)' : undefined,
                            zIndex: 9999,
                        }}
                        className="rounded-xl border border-emerald-100 bg-white shadow-xl ring-1 ring-slate-900/5 overflow-hidden"
                    >
                        {isSearchable && (
                            <div className="p-2 border-b border-emerald-100/80 bg-[#f4faf5]/60">
                                <div className="relative">
                                    <Search className="h-3.5 w-3.5 text-emerald-600 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <input
                                        ref={searchRef}
                                        type="text"
                                        value={query}
                                        onChange={(e) => {
                                            setQuery(e.target.value);
                                            setActiveIdx(0);
                                        }}
                                        placeholder={searchPlaceholder}
                                        className="w-full h-8 rounded-lg border border-emerald-200/80 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
                                    />
                                    {query && (
                                        <button
                                            type="button"
                                            onClick={() => setQuery('')}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                            {filtered.map((opt, idx) => {
                                const isSelected = opt.value === stringValue;
                                const isActive = idx === activeIdx;
                                return (
                                    <button
                                        key={`${opt.value}-${idx}`}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        disabled={opt.disabled}
                                        onMouseEnter={() => setActiveIdx(idx)}
                                        onClick={() => selectOption(opt)}
                                        className={`w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                            isSelected
                                                ? 'bg-emerald-50 text-emerald-900 font-semibold'
                                                : isActive
                                                  ? 'bg-slate-50 text-slate-900'
                                                  : 'text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="text-xs sm:text-sm truncate">
                                                {opt.label}
                                            </div>
                                            {opt.sublabel && (
                                                <div className="text-[11px] text-slate-500 truncate">
                                                    {opt.sublabel}
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            {opt.badge && (
                                                <span className="rounded-md bg-emerald-100/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                                                    {opt.badge}
                                                </span>
                                            )}
                                            {isSelected && (
                                                <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                            )}
                                        </div>
                                    </button>
                                );
                            })}

                            {filtered.length === 0 && (
                                <div className="py-6 text-center text-xs text-slate-400">
                                    {emptyMessage}
                                </div>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
