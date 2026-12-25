import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import FlashToaster from '../components/FlashToaster';
import LegalFooterLinks from '../components/legal/LegalFooterLinks';
import PreferencesControls from '../components/layout/PreferencesControls';
import { usePreferences } from '../contexts/PreferencesContext';

export default function AuthLayout({ title, subtitle, children }) {
    const { schoolName = 'StockSync Academy', schoolLogo = null } = usePage().props;
    const { t } = usePreferences();
    const [logoFailed, setLogoFailed] = useState(false);

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#f4faf5] via-white to-emerald-50/70 dark:from-[#0b1410] dark:via-[#0f1b15] dark:to-[#0c1a14] text-slate-900 flex flex-col justify-between px-4 py-6 sm:py-8">
            <FlashToaster />

            <div className="w-full max-w-md mx-auto flex justify-end mb-4">
                <PreferencesControls compact />
            </div>

            <main className="flex-1 flex items-center justify-center">
                <div className="w-full max-w-md rounded-2xl bg-white border border-emerald-100 shadow-lg shadow-emerald-950/5 overflow-hidden">
                    <div className="px-6 py-4 border-b border-emerald-100/80 bg-[#f4faf5]/60 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            {schoolLogo && !logoFailed ? (
                                <img
                                    src={`/storage/${schoolLogo}`}
                                    alt={schoolName}
                                    decoding="async"
                                    onError={() => setLogoFailed(true)}
                                    className="h-11 w-11 rounded-xl object-cover border border-emerald-200 shadow-2xs shrink-0"
                                />
                            ) : (
                                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-sm shadow-xs shrink-0">
                                    SS
                                </span>
                            )}
                            <div className="min-w-0">
                                <div className="text-lg font-extrabold tracking-tight text-slate-900 leading-tight">
                                    Stock<span className="text-emerald-600">Sync</span>
                                </div>
                                <p className="text-xs text-slate-500 truncate">{schoolName}</p>
                            </div>
                        </div>

                        <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200 shrink-0">
                            <ShieldCheck className="h-3 w-3 text-emerald-700" />
                            {t('auth.badge')}
                        </span>
                    </div>

                    <div className="p-6 sm:p-7">
                        <div className="mb-5">
                            <h1 className="text-xl font-bold text-slate-900">{title}</h1>
                            {subtitle && (
                                <p className="text-xs sm:text-sm text-slate-500 mt-1">{subtitle}</p>
                            )}
                        </div>
                        {children}
                    </div>
                </div>
            </main>

            <footer className="pt-6 text-center text-xs text-slate-500">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
                    <span>
                        © {new Date().getFullYear()} {schoolName}. {t('auth.rights')}
                    </span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
