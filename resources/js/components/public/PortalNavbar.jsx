import { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import PreferencesControls from '../layout/PreferencesControls';

export default function PortalNavbar({ schoolName: propSchoolName }) {
    const { schoolName: sharedSchoolName, schoolLogo = null, auth } = usePage().props;
    const { t } = usePreferences();
    const [logoFailed, setLogoFailed] = useState(false);
    const schoolName = propSchoolName || sharedSchoolName || 'StockSync Academy';
    const role = auth?.user?.role;

    const dashboardUrl =
        role === 'admin'
            ? '/admin/dashboard'
            : role === 'head'
              ? '/head/dashboard'
              : role === 'staff'
                ? '/staff/dashboard'
                : null;

    return (
        <header className="sticky top-0 z-30 border-b border-emerald-100/90 bg-white/95 backdrop-blur-md">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2.5">
                <Link href="/" className="flex items-center gap-2.5 min-w-0">
                    {schoolLogo && !logoFailed ? (
                        <img
                            src={`/storage/${schoolLogo}`}
                            alt={schoolName}
                            decoding="async"
                            onError={() => setLogoFailed(true)}
                            className="h-8 w-8 rounded-lg object-cover border border-emerald-200 shrink-0"
                        />
                    ) : (
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white font-extrabold text-xs shadow-xs shrink-0">
                            SS
                        </span>
                    )}
                    <div className="leading-tight truncate">
                        <div className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900">
                            Stock<span className="text-emerald-600">Sync</span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                            {schoolName} · {t('portal.subtitle_suffix')}
                        </p>
                    </div>
                </Link>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <PreferencesControls compact showLanguageLabel={false} />

                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-emerald-800 transition"
                    >
                        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                        <span className="hidden sm:inline">{t('portal.back_home')}</span>
                        <span className="hidden xs:inline sm:hidden">{t('portal.home_short')}</span>
                    </Link>

                    <Link
                        href={dashboardUrl || '/login'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition"
                    >
                        {dashboardUrl ? t('landing.nav.dashboard') : t('landing.nav.sign_in')}
                        <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                </div>
            </div>
        </header>
    );
}
