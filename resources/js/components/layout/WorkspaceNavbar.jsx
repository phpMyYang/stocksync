import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Bell, Menu, Search, X } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import PreferencesControls from './PreferencesControls';

export default function WorkspaceNavbar({
    dashboardHref = '/dashboard',
    schoolName = 'StockSync Academy',
    schoolLogo = null,
    mobileMenuOpen = false,
    onToggleMobileMenu,
    onOpenSearch,
}) {
    const [logoFailed, setLogoFailed] = useState(false);
    const { t } = usePreferences();

    return (
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-emerald-100 print:hidden">
            <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onToggleMobileMenu}
                        className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition cursor-pointer shrink-0"
                        aria-label={t('navbar.toggle_menu')}
                    >
                        {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                    </button>

                    <Link href={dashboardHref} className="flex items-center gap-2.5 min-w-0">
                        {schoolLogo && !logoFailed ? (
                            <img
                                src={`/storage/${schoolLogo}`}
                                alt={schoolName}
                                onError={() => setLogoFailed(true)}
                                className="h-9 w-9 rounded-xl object-cover border border-emerald-200 bg-white shadow-2xs shrink-0"
                            />
                        ) : (
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white text-xs font-extrabold shadow-xs shrink-0">
                                SS
                            </span>
                        )}

                        <div className="min-w-0 leading-tight">
                            <div className="font-extrabold text-sm sm:text-base tracking-tight text-slate-900 truncate">
                                {schoolName}
                            </div>
                            <div className="text-[11px] font-semibold text-emerald-700 truncate">
                                Stock<span className="text-slate-500 font-medium">Sync</span>
                            </div>
                        </div>
                    </Link>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={onOpenSearch}
                        title={t('navbar.search_title')}
                        aria-label={t('navbar.search_title')}
                        className="hidden sm:flex items-center justify-between gap-2 w-52 lg:w-72 h-9 rounded-xl border border-emerald-200/80 bg-[#f6fbf7] hover:bg-emerald-50/70 hover:border-emerald-300 px-3 text-xs text-slate-500 transition cursor-pointer shadow-2xs"
                    >
                        <span className="inline-flex items-center gap-2 min-w-0">
                            <Search className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                            <span className="truncate">{t('navbar.search_placeholder')}</span>
                        </span>
                        <kbd className="rounded-md border border-emerald-200/80 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 shrink-0">
                            Ctrl K
                        </kbd>
                    </button>

                    <button
                        type="button"
                        onClick={onOpenSearch}
                        title={t('navbar.search_title')}
                        aria-label={t('navbar.search_title')}
                        className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200/80 bg-[#f6fbf7] text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                    >
                        <Search className="h-4 w-4" />
                    </button>

                    <PreferencesControls />

                    <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        title={t('navbar.notifications_soon')}
                        aria-label={t('navbar.notifications_soon')}
                        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/90 text-slate-400 cursor-not-allowed opacity-75"
                    >
                        <Bell className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </header>
    );
}
