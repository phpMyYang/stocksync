import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

const CONFIRM_CONTEXT_KEY = '__stocksync_confirm_context__';
const CONFIRM_HANDLER_KEY = '__stocksync_confirm_handler__';

const ConfirmContext =
    globalThis[CONFIRM_CONTEXT_KEY] || (globalThis[CONFIRM_CONTEXT_KEY] = createContext(null));

const TONE_STYLES = {
    emerald: {
        icon: CheckCircle2,
        iconBox: 'bg-emerald-50 border-emerald-200 text-emerald-700',
        confirmBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white focus:ring-emerald-200',
        badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        badgeText: 'Confirm Action',
    },
    blue: {
        icon: CheckCircle2,
        iconBox: 'bg-blue-50 border-blue-200 text-blue-700',
        confirmBtn: 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-200',
        badge: 'bg-blue-50 text-blue-800 border-blue-200',
        badgeText: 'Confirm Update',
    },
    amber: {
        icon: AlertTriangle,
        iconBox: 'bg-amber-50 border-amber-200 text-amber-700',
        confirmBtn: 'bg-amber-600 hover:bg-amber-700 text-white focus:ring-amber-200',
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        badgeText: 'Please Review',
    },
    rose: {
        icon: ShieldAlert,
        iconBox: 'bg-rose-50 border-rose-200 text-rose-700',
        confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-200',
        badge: 'bg-rose-50 text-rose-800 border-rose-200',
        badgeText: 'Critical Action',
    },
};

export function ConfirmationModal({
    open,
    title = 'Confirm Action',
    message = 'Are you sure you want to proceed with this action?',
    confirmLabel = 'Confirm & Proceed',
    cancelLabel,
    tone = 'emerald',
    details = [],
    onConfirm,
    onCancel,
}) {
    const { t } = usePreferences();
    const resolvedCancelLabel = cancelLabel || t('common.cancel');
    const confirmBtnRef = useRef(null);

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onCancel?.();
            }
        };

        const timer = setTimeout(() => confirmBtnRef.current?.focus(), 20);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            clearTimeout(timer);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onCancel]);

    if (!open || typeof document === 'undefined') return null;

    const palette = TONE_STYLES[tone] || TONE_STYLES.emerald;
    const Icon = palette.icon;
    const validDetails = Array.isArray(details)
        ? details.filter(
              (d) => d && d.label && d.value !== undefined && d.value !== null && d.value !== ''
          )
        : [];

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ss-confirm-title"
            aria-describedby="ss-confirm-message"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onCancel?.();
            }}
            className="fixed inset-0 z-[99999] bg-slate-900/55 backdrop-blur-[2px] flex items-center justify-center p-4 print:hidden"
        >
            <div className="w-full max-w-md rounded-2xl bg-white border border-emerald-100 shadow-2xl ring-1 ring-slate-900/5 overflow-hidden">
                <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                            <span
                                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border shrink-0 ${palette.iconBox}`}
                            >
                                <Icon className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                                <span
                                    className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-1 ${palette.badge}`}
                                >
                                    {palette.badgeText}
                                </span>
                                <h2
                                    id="ss-confirm-title"
                                    className="text-base font-bold text-slate-900 leading-snug"
                                >
                                    {title}
                                </h2>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onCancel}
                            aria-label={t('common.close')}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer shrink-0"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <p
                        id="ss-confirm-message"
                        className="text-xs sm:text-sm text-slate-600 leading-relaxed"
                    >
                        {message}
                    </p>

                    {validDetails.length > 0 && (
                        <dl className="rounded-xl bg-[#f4faf5]/80 border border-emerald-100 px-3.5 py-2.5 space-y-1.5 text-xs">
                            {validDetails.map((item, idx) => (
                                <div
                                    key={`${item.label}-${idx}`}
                                    className="flex items-center justify-between gap-3"
                                >
                                    <dt className="text-slate-500 font-medium shrink-0">
                                        {item.label}
                                    </dt>
                                    <dd className="font-semibold text-slate-900 text-right truncate">
                                        {String(item.value)}
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    )}
                </div>

                <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" />
                        {resolvedCancelLabel}
                    </button>
                    <button
                        ref={confirmBtnRef}
                        type="button"
                        onClick={onConfirm}
                        className={`ss-btn shadow-xs focus:outline-none focus:ring-2 ${palette.confirmBtn}`}
                    >
                        <Check className="h-3.5 w-3.5" />
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

export function ConfirmDialogProvider({ children }) {
    const [dialog, setDialog] = useState(null);
    const resolverRef = useRef(null);

    const closeWith = useCallback((result) => {
        const resolve = resolverRef.current;
        resolverRef.current = null;
        setDialog(null);
        resolve?.(result);
    }, []);

    const confirm = useCallback((options = {}) => {
        if (resolverRef.current) {
            resolverRef.current(false);
            resolverRef.current = null;
        }

        return new Promise((resolve) => {
            resolverRef.current = resolve;
            setDialog({
                title: options.title || 'Confirm Action',
                message: options.message || 'Are you sure you want to continue?',
                confirmLabel: options.confirmLabel || 'Confirm & Proceed',
                cancelLabel: options.cancelLabel || '',
                tone: options.tone || 'emerald',
                details: options.details || [],
            });
        });
    }, []);

    useEffect(() => {
        globalThis[CONFIRM_HANDLER_KEY] = confirm;
        return () => {
            if (globalThis[CONFIRM_HANDLER_KEY] === confirm) {
                delete globalThis[CONFIRM_HANDLER_KEY];
            }
        };
    }, [confirm]);

    return (
        <ConfirmContext.Provider value={confirm}>
            {children}
            <ConfirmationModal
                open={Boolean(dialog)}
                title={dialog?.title}
                message={dialog?.message}
                confirmLabel={dialog?.confirmLabel}
                cancelLabel={dialog?.cancelLabel}
                tone={dialog?.tone}
                details={dialog?.details}
                onConfirm={() => closeWith(true)}
                onCancel={() => closeWith(false)}
            />
        </ConfirmContext.Provider>
    );
}

export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (ctx) return ctx;

    return async (options = {}) => {
        if (typeof globalThis[CONFIRM_HANDLER_KEY] === 'function') {
            return globalThis[CONFIRM_HANDLER_KEY](options);
        }
        return window.confirm(options.message || options.title || 'Are you sure?');
    };
}

export default ConfirmationModal;
