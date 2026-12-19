import { openLegalModal } from './legalContent';

export default function LegalFooterLinks({ className = '' }) {
    return (
        <div
            className={`inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs ${className}`}
        >
            <button
                type="button"
                onClick={() => openLegalModal('terms')}
                className="text-slate-500 hover:text-emerald-700 font-medium hover:underline cursor-pointer"
            >
                Terms &amp; Conditions
            </button>
            <span className="text-slate-300" aria-hidden="true">
                ·
            </span>
            <button
                type="button"
                onClick={() => openLegalModal('privacy')}
                className="text-slate-500 hover:text-emerald-700 font-medium hover:underline cursor-pointer"
            >
                Privacy Policy
            </button>
            <span className="text-slate-300" aria-hidden="true">
                ·
            </span>
            <button
                type="button"
                onClick={() => openLegalModal('cookies')}
                className="text-slate-500 hover:text-emerald-700 font-medium hover:underline cursor-pointer"
            >
                Cookies Policy
            </button>
        </div>
    );
}
