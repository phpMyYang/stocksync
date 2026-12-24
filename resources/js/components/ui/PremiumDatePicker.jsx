import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { getPhTodayIso, PH_TZ_LABEL } from '../../lib/format';

const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIsoDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return null;
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return null;
    return { year: y, month: m - 1, day: d };
}

function toIsoDate(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatReadableDate(iso) {
    const parsed = parseIsoDate(iso);
    if (!parsed) return '';
    return `${MONTHS[parsed.month].slice(0, 3)} ${parsed.day}, ${parsed.year}`;
}

function getTodayIso() {
    return getPhTodayIso();
}

export default function PremiumDatePicker({
    value = '',
    onChange,
    placeholder = 'Select date...',
    required = false,
    disabled = false,
    clearable = null,
    min = '',
    max = '',
    size = 'md',
    className = '',
    id,
}) {
    const [open, setOpen] = useState(false);
    const [coords, setCoords] = useState({ top: 0, left: 0, flipUp: false });

    const initialParsed = parseIsoDate(value) || parseIsoDate(getTodayIso());
    const [viewYear, setViewYear] = useState(initialParsed.year);
    const [viewMonth, setViewMonth] = useState(initialParsed.month);

    const triggerRef = useRef(null);
    const popoverRef = useRef(null);

    const canClear = clearable !== null ? clearable : !required;
    const todayIso = getTodayIso();

    useEffect(() => {
        const parsed = parseIsoDate(value);
        if (parsed) {
            setViewYear(parsed.year);
            setViewMonth(parsed.month);
        }
    }, [value]);

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return;
        const rect = triggerRef.current.getBoundingClientRect();
        const popoverWidth = 288;
        const popoverHeight = 328;
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        const flipUp = spaceBelow < popoverHeight && spaceAbove > spaceBelow;

        setCoords({
            top: flipUp ? rect.top - 6 : rect.bottom + 6,
            left: Math.max(8, Math.min(rect.left, window.innerWidth - popoverWidth - 8)),
            flipUp,
        });
    }, []);

    useEffect(() => {
        if (!open) return;
        updatePosition();

        const handleOutside = (e) => {
            if (triggerRef.current?.contains(e.target) || popoverRef.current?.contains(e.target)) {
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

    const yearOptions = useMemo(() => {
        const currentYear = new Date().getFullYear();
        const start = Math.min(currentYear - 6, viewYear - 2);
        const end = Math.max(currentYear + 6, viewYear + 2);
        const list = [];
        for (let y = start; y <= end; y += 1) list.push(y);
        return list;
    }, [viewYear]);

    const calendarCells = useMemo(() => {
        const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const cells = [];

        for (let i = 0; i < firstDayOfWeek; i += 1) {
            cells.push(null);
        }
        for (let d = 1; d <= daysInMonth; d += 1) {
            cells.push(toIsoDate(viewYear, viewMonth, d));
        }
        return cells;
    }, [viewYear, viewMonth]);

    const goMonth = (delta) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
    };

    const isOutOfBounds = (iso) => {
        if (min && iso < min) return true;
        if (max && iso > max) return true;
        return false;
    };

    const selectDate = (iso) => {
        if (isOutOfBounds(iso)) return;
        onChange?.(iso);
        setOpen(false);
        triggerRef.current?.focus();
    };

    const triggerHeight =
        size === 'sm' ? 'h-8 px-2.5 text-xs rounded-lg' : 'h-10 px-3.5 text-sm rounded-xl';

    return (
        <div className={`relative w-full ${className}`}>
            <input
                type="text"
                tabIndex={-1}
                aria-hidden="true"
                required={required}
                value={value || ''}
                onChange={() => {}}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
            />

            <button
                ref={triggerRef}
                id={id}
                type="button"
                disabled={disabled}
                aria-expanded={open}
                onClick={() => !disabled && setOpen((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 border bg-white text-left shadow-2xs transition cursor-pointer disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed ${triggerHeight} ${
                    open
                        ? 'border-emerald-500 ring-2 ring-emerald-100'
                        : 'border-slate-200 hover:border-emerald-300'
                }`}
            >
                <span className="inline-flex items-center gap-2 min-w-0 flex-1 truncate">
                    <Calendar className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    {value ? (
                        <span className="font-medium text-slate-900 truncate">
                            {formatReadableDate(value)}
                        </span>
                    ) : (
                        <span className="text-slate-400 truncate">{placeholder}</span>
                    )}
                </span>

                <span className="flex items-center gap-1 shrink-0">
                    {canClear && value && !disabled && (
                        <span
                            role="button"
                            tabIndex={-1}
                            title="Clear date"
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
                        ref={popoverRef}
                        style={{
                            position: 'fixed',
                            top: coords.top,
                            left: coords.left,
                            width: 288,
                            transform: coords.flipUp ? 'translateY(-100%)' : undefined,
                            zIndex: 9999,
                        }}
                        className="rounded-2xl border border-emerald-100 bg-white p-3.5 shadow-xl ring-1 ring-slate-900/5"
                    >
                        <div className="flex items-center justify-between gap-1.5 mb-3">
                            <button
                                type="button"
                                onClick={() => goMonth(-1)}
                                aria-label="Previous month"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-100 bg-[#f4faf5] text-slate-600 hover:bg-emerald-100 hover:text-emerald-800 cursor-pointer"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            <div className="flex items-center gap-1">
                                <select
                                    value={viewMonth}
                                    onChange={(e) => setViewMonth(Number(e.target.value))}
                                    aria-label="Select month"
                                    className="h-7 rounded-lg border border-emerald-100 bg-[#f4faf5] px-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none cursor-pointer"
                                >
                                    {MONTHS.map((m, idx) => (
                                        <option key={m} value={idx}>
                                            {m.slice(0, 3)}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    value={viewYear}
                                    onChange={(e) => setViewYear(Number(e.target.value))}
                                    aria-label="Select year"
                                    className="h-7 rounded-lg border border-emerald-100 bg-[#f4faf5] px-1.5 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:outline-none cursor-pointer"
                                >
                                    {yearOptions.map((y) => (
                                        <option key={y} value={y}>
                                            {y}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <button
                                type="button"
                                onClick={() => goMonth(1)}
                                aria-label="Next month"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-100 bg-[#f4faf5] text-slate-600 hover:bg-emerald-100 hover:text-emerald-800 cursor-pointer"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="grid grid-cols-7 gap-1 mb-1">
                            {WEEKDAYS.map((day) => (
                                <div
                                    key={day}
                                    className="text-center text-[10px] font-bold uppercase text-slate-400 py-1"
                                >
                                    {day}
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-7 gap-1">
                            {calendarCells.map((iso, idx) => {
                                if (!iso) return <div key={`empty-${idx}`} />;
                                const isSelected = value?.slice(0, 10) === iso;
                                const isToday = iso === todayIso;
                                const out = isOutOfBounds(iso);
                                const dayNum = Number(iso.slice(8, 10));

                                return (
                                    <button
                                        key={iso}
                                        type="button"
                                        disabled={out}
                                        onClick={() => selectDate(iso)}
                                        className={`h-8 w-full rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                            isSelected
                                                ? 'bg-emerald-600 text-white shadow-xs'
                                                : isToday
                                                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-100'
                                                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                        }`}
                                    >
                                        {dayNum}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-emerald-100 flex items-center justify-between text-xs">
                            <button
                                type="button"
                                disabled={isOutOfBounds(todayIso)}
                                onClick={() => selectDate(todayIso)}
                                className="font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-40 cursor-pointer"
                            >
                                Today
                            </button>
                            {canClear && value ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onChange?.('');
                                        setOpen(false);
                                    }}
                                    className="font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                                >
                                    Clear
                                </button>
                            ) : (
                                <span className="font-mono text-[10px] text-slate-400">
                                    {value || 'YYYY-MM-DD'}
                                </span>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}

export function PremiumTimePicker({
    value = '',
    onChange,
    placeholder = 'Select time...',
    required = false,
    disabled = false,
    className = '',
}) {
    const [rawH, rawM] = (value || '').split(':');
    const hasValue = rawH !== '' && rawH !== undefined;
    const h24 = hasValue ? Number(rawH) : null;
    const period = h24 === null ? 'AM' : h24 >= 12 ? 'PM' : 'AM';
    const hour12 = h24 === null ? '' : String(h24 % 12 === 0 ? 12 : h24 % 12).padStart(2, '0');
    const minutes = rawM || '';

    const update = (nextH12, nextM, nextPeriod) => {
        if (!nextH12 && !nextM) {
            onChange?.('');
            return;
        }
        const hNum = Number(nextH12 || '08');
        const p = nextPeriod || period || 'AM';
        let converted = hNum % 12;
        if (p === 'PM') converted += 12;
        onChange?.(`${String(converted).padStart(2, '0')}:${nextM || '00'}`);
    };

    return (
        <div
            className={`w-full h-10 rounded-xl border border-slate-200 bg-white px-3 flex items-center gap-2 shadow-2xs focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100 ${className}`}
        >
            <Clock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <select
                required={required}
                disabled={disabled}
                value={hour12}
                onChange={(e) => update(e.target.value, minutes || '00', period)}
                aria-label="Hour"
                className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none cursor-pointer"
            >
                <option value="" disabled>
                    HH
                </option>
                {Array.from({ length: 12 }, (_, idx) => String(idx + 1).padStart(2, '0')).map(
                    (hh) => (
                        <option key={hh} value={hh}>
                            {hh}
                        </option>
                    )
                )}
            </select>
            <span className="text-slate-400 font-bold">:</span>
            <select
                required={required}
                disabled={disabled}
                value={minutes}
                onChange={(e) => update(hour12 || '08', e.target.value, period)}
                aria-label="Minute"
                className="bg-transparent text-sm font-medium text-slate-800 focus:outline-none cursor-pointer"
            >
                <option value="" disabled>
                    MM
                </option>
                {['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'].map(
                    (mm) => (
                        <option key={mm} value={mm}>
                            {mm}
                        </option>
                    )
                )}
            </select>
            <select
                disabled={disabled}
                value={period}
                onChange={(e) => update(hour12 || '08', minutes || '00', e.target.value)}
                aria-label="AM or PM"
                className="bg-transparent text-xs font-bold text-emerald-700 focus:outline-none cursor-pointer"
            >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
            </select>
            <span className="text-[11px] font-semibold text-slate-400">{PH_TZ_LABEL}</span>
            {!value && <span className="text-xs text-slate-400 ml-auto">{placeholder}</span>}
        </div>
    );
}
