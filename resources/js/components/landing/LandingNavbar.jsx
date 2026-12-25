import { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    HelpCircle,
    Home,
    LayoutGrid,
    ListChecks,
    Menu,
    Users,
    X,
} from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import PreferencesControls from '../layout/PreferencesControls';

const NAV_LINKS = [
    { id: 'home', labelKey: 'landing.nav.home', href: '#home', icon: Home },
    { id: 'modules', labelKey: 'landing.nav.modules', href: '#modules', icon: LayoutGrid },
    { id: 'workflow', labelKey: 'landing.nav.workflow', href: '#workflow', icon: ListChecks },
    { id: 'roles', labelKey: 'landing.nav.roles', href: '#roles', icon: Users },
    { id: 'faq', labelKey: 'landing.nav.faq', href: '#faq', icon: HelpCircle },
];

export default function LandingNavbar({
    branding = {},
    activeSchoolYear = null,
    dashboardUrl = null,
    activeSection = 'home',
    onSelectSection,
}) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const [logoFailed, setLogoFailed] = useState(false);
    const { t } = usePreferences();

    const handleNavClick = (sectionId) => {
        onSelectSection?.(sectionId);
        setMobileOpen(false);
    };

    return (
        <header className="sticky top-0 z-30 border-b border-emerald-100/90 bg-white/95 backdrop-blur-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
                <a
                    href="#home"
                    onClick={() => handleNavClick('home')}
                    className="flex items-center gap-2 min-w-0"
                >
                    {branding.school_logo && !logoFailed ? (
                        <img
                            src={`/storage/${branding.school_logo}`}
                            alt={branding.school_name}
                            onError={() => setLogoFailed(true)}
                            className="h-8 w-8 rounded-lg object-cover border border-emerald-200 shrink-0"
                        />
                    ) : (
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white font-extrabold text-xs shadow-xs shrink-0">
                            SS
                        </span>
                    )}
                    <div className="leading-tight truncate">
                        <span className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900">
                            Stock<span className="text-emerald-600">Sync</span>
                        </span>
                        {activeSchoolYear && (
                            <span className="hidden lg:inline-block ml-2 align-middle text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {activeSchoolYear}
                            </span>
                        )}
                    </div>
                </a>

                <nav className="hidden md:flex items-center gap-1" aria-label="Landing sections">
                    {NAV_LINKS.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeSection === item.id;
                        return (
                            <a
                                key={item.id}
                                href={item.href}
                                onClick={() => handleNavClick(item.id)}
                                aria-current={isActive ? 'location' : undefined}
                                className={`relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                                    isActive
                                        ? 'bg-emerald-50 text-emerald-800'
                                        : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-700'
                                }`}
                            >
                                <Icon
                                    className={`h-3.5 w-3.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`}
                                />
                                <span>{t(item.labelKey)}</span>
                                {isActive && (
                                    <span className="absolute inset-x-2.5 -bottom-[9px] h-0.5 rounded-full bg-emerald-600" />
                                )}
                            </a>
                        );
                    })}
                </nav>

                <div className="hidden md:flex items-center gap-2 shrink-0">
                    <PreferencesControls compact />

                    <Link
                        href="/request-supplies"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition"
                    >
                        <Building2 className="h-3.5 w-3.5" />
                        {t('landing.nav.dept_portal')}
                    </Link>

                    <Link
                        href={dashboardUrl || '/login'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition"
                    >
                        {dashboardUrl ? t('landing.nav.dashboard') : t('landing.nav.sign_in')}
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                <div className="flex md:hidden items-center gap-1.5 shrink-0">
                    <PreferencesControls compact showLanguageLabel={false} />
                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        className="inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-800 cursor-pointer"
                        aria-label={t('navbar.toggle_menu')}
                    >
                        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </div>

            {mobileOpen && (
                <div className="md:hidden border-t border-emerald-100 bg-white px-4 py-3 space-y-2.5">
                    <div className="flex flex-col gap-1">
                        {NAV_LINKS.map((item) => {
                            const Icon = item.icon;
                            const isActive = activeSection === item.id;
                            return (
                                <a
                                    key={item.id}
                                    href={item.href}
                                    onClick={() => handleNavClick(item.id)}
                                    className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                        isActive
                                            ? 'bg-emerald-600 text-white'
                                            : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <Icon className="h-4 w-4" />
                                        {t(item.labelKey)}
                                    </span>
                                    {isActive && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                    )}
                                </a>
                            );
                        })}
                    </div>
                    <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                        <Link
                            href="/request-supplies"
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
                        >
                            <Building2 className="h-3.5 w-3.5" />
                            {t('landing.nav.dept_portal')}
                        </Link>
                        <Link
                            href={dashboardUrl || '/login'}
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                        >
                            {dashboardUrl ? t('landing.nav.dashboard') : t('landing.nav.sign_in')}
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}
