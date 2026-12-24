import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Cookie, FileText, Lock, ShieldCheck, X } from 'lucide-react';
import {
    getLegalDocuments,
    LEGAL_CONSENT_STORAGE_KEY,
    LEGAL_POLICY_VERSION,
    OPEN_LEGAL_MODAL_EVENT,
} from './legalContent';
import { formatDateTime } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

const TABS = [
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
    { id: 'cookies', label: 'Cookies Policy', icon: Cookie },
];

function readSavedConsent() {
    try {
        const raw = window.localStorage.getItem(LEGAL_CONSENT_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.version === LEGAL_POLICY_VERSION && parsed?.acceptedAt) {
            return parsed;
        }
        return null;
    } catch {
        return null;
    }
}

export default function LegalConsentModal({ schoolName = 'StockSync Academy' }) {
    const { t } = usePreferences();
    const [consent, setConsent] = useState(() => readSavedConsent());
    const [isOpen, setIsOpen] = useState(() => !readSavedConsent());
    const [activeTab, setActiveTab] = useState('terms');
    const [checked, setChecked] = useState(false);

    const docs = useMemo(() => getLegalDocuments(schoolName), [schoolName]);
    const currentDoc = docs[activeTab] || docs.terms;
    const isMandatory = !consent;

    useEffect(() => {
        const handleOpen = (e) => {
            const requestedTab = e.detail?.tab;
            if (requestedTab && docs[requestedTab]) {
                setActiveTab(requestedTab);
            }
            setIsOpen(true);
        };

        window.addEventListener(OPEN_LEGAL_MODAL_EVENT, handleOpen);
        return () => window.removeEventListener(OPEN_LEGAL_MODAL_EVENT, handleOpen);
    }, [docs]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !isMandatory) {
                setIsOpen(false);
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [isOpen, isMandatory]);

    const handleAgree = () => {
        if (!checked) return;

        const record = {
            version: LEGAL_POLICY_VERSION,
            acceptedAt: new Date().toISOString(),
        };

        try {
            window.localStorage.setItem(LEGAL_CONSENT_STORAGE_KEY, JSON.stringify(record));
        } catch {
            // Continue gracefully if storage is restricted
        }

        setConsent(record);
        setIsOpen(false);
    };

    if (!isOpen) return null;

    const acceptedDateLabel = consent?.acceptedAt ? formatDateTime(consent.acceptedAt) : null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="stocksync-legal-modal-title"
            onClick={() => {
                if (!isMandatory) setIsOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white border border-emerald-200 shadow-2xl overflow-hidden"
            >
                <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 to-emerald-800 text-white flex items-start justify-between gap-3 shrink-0">
                    <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/20 shrink-0">
                            <ShieldCheck className="h-5 w-5 text-emerald-100" />
                        </span>
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <h2
                                    id="stocksync-legal-modal-title"
                                    className="text-base sm:text-lg font-extrabold"
                                >
                                    Terms, Privacy &amp; Cookies Notice
                                </h2>
                                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-white/15 text-emerald-100">
                                    v{LEGAL_POLICY_VERSION}
                                </span>
                            </div>
                            <p className="text-xs text-emerald-100 mt-0.5">
                                {schoolName} · Please review our policies before using StockSync.
                            </p>
                        </div>
                    </div>

                    {!isMandatory && (
                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/15 transition cursor-pointer"
                            aria-label={t('common.close')}
                        >
                            <X className="h-4 w-4" />
                        </button>
                    )}
                </div>

                <div className="px-5 pt-3 pb-2 border-b border-emerald-100 bg-[#f4faf5]/70 flex flex-wrap gap-2 shrink-0">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                    active
                                        ? 'bg-emerald-600 text-white shadow-2xs'
                                        : 'bg-white border border-emerald-200/80 text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-100 px-4 py-3 text-xs text-emerald-900">
                        <strong>{currentDoc.label}:</strong> {currentDoc.summary}
                    </div>

                    <div className="space-y-3.5">
                        {currentDoc.sections.map((section) => (
                            <div key={section.heading} className="space-y-1">
                                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                                    {section.heading}
                                </h3>
                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    {section.body}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="px-5 py-4 border-t border-emerald-100 bg-slate-50/80 space-y-3 shrink-0">
                    {isMandatory ? (
                        <>
                            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => setChecked(e.target.checked)}
                                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                                />
                                <span>
                                    I have read and agree to the{' '}
                                    <strong className="text-slate-900">
                                        Terms &amp; Conditions
                                    </strong>
                                    ,{' '}
                                    <strong className="text-slate-900">
                                        Privacy Policy (RA 10173)
                                    </strong>
                                    , and{' '}
                                    <strong className="text-slate-900">
                                        Essential Cookies Policy
                                    </strong>{' '}
                                    of {schoolName}.
                                </span>
                            </label>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                                    <Lock className="h-3.5 w-3.5 text-emerald-600" />
                                    Strictly necessary cookies only · No ad trackers
                                </span>
                                <button
                                    type="button"
                                    disabled={!checked}
                                    onClick={handleAgree}
                                    className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold px-5 py-2.5 shadow-xs transition cursor-pointer"
                                >
                                    <CheckCircle2 className="h-4 w-4" />I Agree &amp; Continue
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="h-4 w-4" />
                                Accepted on {acceptedDateLabel}
                            </span>
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 transition cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('common.close')}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
