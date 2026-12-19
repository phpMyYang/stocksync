import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, Building2, Menu, X } from 'lucide-react';

const NAV_LINKS = [
    { label: 'Modules', href: '#modules' },
    { label: 'Workflow', href: '#workflow' },
    { label: 'Roles', href: '#roles' },
];

export default function LandingNavbar({
    branding = {},
    activeSchoolYear = null,
    dashboardUrl = null,
}) {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <header className="sticky top-0 z-30 border-b border-emerald-100/90 bg-white/90 backdrop-blur-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                <Link href="/" className="flex items-center gap-2.5 min-w-0">
                    {branding.school_logo ? (
                        <img
                            src={`/storage/${branding.school_logo}`}
                            alt={branding.school_name}
                            className="h-9 w-9 rounded-xl object-cover border border-emerald-200 shrink-0"
                        />
                    ) : (
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-xs shadow-xs shrink-0">
                            SS
                        </span>
                    )}
                    <div className="leading-tight truncate">
                        <span className="font-extrabold text-base tracking-tight text-slate-900">
                            Stock<span className="text-emerald-600">Sync</span>
                        </span>
                        {activeSchoolYear && (
                            <span className="hidden sm:inline-block ml-2 align-middle text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                {activeSchoolYear}
                            </span>
                        )}
                    </div>
                </Link>

                <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
                    {NAV_LINKS.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="hover:text-emerald-700 transition"
                        >
                            {item.label}
                        </a>
                    ))}
                </nav>

                <div className="hidden md:flex items-center gap-2.5">
                    <Link
                        href="/request-supplies"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition"
                    >
                        <Building2 className="h-3.5 w-3.5" />
                        Department Portal
                    </Link>

                    {dashboardUrl ? (
                        <Link
                            href={dashboardUrl}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
                        >
                            Go to Dashboard
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    ) : (
                        <Link
                            href="/login"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition"
                        >
                            Sign In
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => setMobileOpen((prev) => !prev)}
                    className="md:hidden inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-800 cursor-pointer"
                    aria-label="Toggle navigation"
                >
                    {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
            </div>

            {mobileOpen && (
                <div className="md:hidden border-t border-emerald-100 bg-white px-4 py-4 space-y-3">
                    <div className="flex flex-col gap-2 text-sm font-medium text-slate-700">
                        {NAV_LINKS.map((item) => (
                            <a
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileOpen(false)}
                                className="py-1.5 hover:text-emerald-700"
                            >
                                {item.label}
                            </a>
                        ))}
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                        <Link
                            href="/request-supplies"
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800"
                        >
                            <Building2 className="h-4 w-4" />
                            Open Department Portal
                        </Link>
                        <Link
                            href={dashboardUrl || '/login'}
                            onClick={() => setMobileOpen(false)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white"
                        >
                            {dashboardUrl ? 'Go to Dashboard' : 'Staff / Admin Sign In'}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
}
