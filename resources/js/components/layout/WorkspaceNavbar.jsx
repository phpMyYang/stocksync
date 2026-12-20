import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Bell, Languages, Menu, Search, SunMoon, X } from 'lucide-react';

export default function WorkspaceNavbar({
    dashboardHref = '/dashboard',
    schoolName = 'StockSync Academy',
    schoolLogo = null,
    mobileMenuOpen = false,
    onToggleMobileMenu,
}) {
    const [logoFailed, setLogoFailed] = useState(false);

    return (
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-emerald-100 print:hidden">
            <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onToggleMobileMenu}
                        className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 transition cursor-pointer shrink-0"
                        aria-label="Toggle navigation menu"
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
                    <div
                        title="Global search (Coming soon)"
                        className="hidden sm:flex items-center relative w-52 lg:w-72"
                    >
                        <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                        <input
                            type="text"
                            disabled
                            readOnly
                            value=""
                            aria-label="Global search (coming soon)"
                            placeholder="Search workspace..."
                            className="w-full h-9 rounded-xl border border-slate-200/90 bg-slate-50/90 pl-8 pr-12 text-xs text-slate-400 placeholder:text-slate-400 cursor-not-allowed select-none"
                        />
                        <span className="pointer-events-none absolute right-2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-400">
                            Soon
                        </span>
                    </div>

                    <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        title="Global search (Coming soon)"
                        aria-label="Global search (Coming soon)"
                        className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/90 text-slate-400 cursor-not-allowed opacity-75"
                    >
                        <Search className="h-4 w-4" />
                    </button>

                    <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        title="Language switcher (Coming soon)"
                        aria-label="Language switcher (Coming soon)"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/90 text-slate-400 cursor-not-allowed opacity-75"
                    >
                        <Languages className="h-4 w-4" />
                    </button>

                    <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        title="Theme switcher (Coming soon)"
                        aria-label="Theme switcher (Coming soon)"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/90 text-slate-400 cursor-not-allowed opacity-75"
                    >
                        <SunMoon className="h-4 w-4" />
                    </button>

                    <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        title="Notifications (Coming soon)"
                        aria-label="Notifications (Coming soon)"
                        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50/90 text-slate-400 cursor-not-allowed opacity-75"
                    >
                        <Bell className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </header>
    );
}
