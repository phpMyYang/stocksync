import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckSquare, X } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

export function getRowOffset(paginatorOrPagination) {
    if (!paginatorOrPagination || Array.isArray(paginatorOrPagination)) {
        return 0;
    }
    const source = paginatorOrPagination.meta || paginatorOrPagination;
    const from = Number(source.from || 0);
    if (from > 0) return from - 1;

    const page = Number(source.current_page || source.page || 1);
    const perPage = Number(source.per_page || source.perPage || 0);
    return page > 1 && perPage > 0 ? (page - 1) * perPage : 0;
}

export function TableCheckbox({
    checked = false,
    indeterminate = false,
    disabled = false,
    onChange,
    ariaLabel = 'Select row',
}) {
    const inputRef = useRef(null);

    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.indeterminate = Boolean(indeterminate && !checked);
        }
    }, [indeterminate, checked]);

    return (
        <input
            ref={inputRef}
            type="checkbox"
            checked={Boolean(checked)}
            disabled={disabled}
            onChange={(e) => onChange?.(e.target.checked)}
            aria-label={ariaLabel}
            className="ss-checkbox"
        />
    );
}

export function useTableSelection(visibleKeys = []) {
    const [selected, setSelected] = useState([]);
    const keySignature = visibleKeys.join('|');

    useEffect(() => {
        const validSet = new Set(visibleKeys);
        setSelected((prev) => {
            const next = prev.filter((k) => validSet.has(k));
            return next.length === prev.length ? prev : next;
        });
    }, [keySignature]);

    const selectedSet = useMemo(() => new Set(selected), [selected]);
    const allSelected = visibleKeys.length > 0 && selected.length === visibleKeys.length;
    const someSelected = selected.length > 0 && !allSelected;

    const isSelected = (key) => selectedSet.has(key);

    const toggle = (key) => {
        setSelected((prev) =>
            prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
        );
    };

    const toggleAll = () => {
        setSelected(allSelected ? [] : [...visibleKeys]);
    };

    const clear = () => setSelected([]);

    return {
        selected,
        selectedCount: selected.length,
        isSelected,
        toggle,
        toggleAll,
        clear,
        allSelected,
        someSelected,
    };
}

export function TableSelectionBar({ count = 0, itemLabel = 'items', onClear, children }) {
    const { t } = usePreferences();
    if (count <= 0) return null;

    return (
        <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
            <div className="inline-flex items-center gap-2 font-semibold text-emerald-900">
                <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                    <strong>{count}</strong> {itemLabel} {t('table.selected')}
                </span>
                {onClear && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                    >
                        <X className="h-3 w-3" />
                        {t('table.clear')}
                    </button>
                )}
            </div>
            <div className="flex flex-wrap items-center gap-2">{children}</div>
        </div>
    );
}
