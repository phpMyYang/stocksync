import { Link, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function PortalNavbar({ schoolName: propSchoolName }) {
    const { schoolName: sharedSchoolName, schoolLogo = null, auth } = usePage().props;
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
            <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
                <Link href="/" className="flex items-center gap-2.5 min-w-0">
                    {schoolLogo ? (
                        <img
                            src={`/storage/${schoolLogo}`}
                            alt={schoolName}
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
                            {schoolName} · Department Portal
                        </p>
                    </div>
                </Link>

                <div className="flex items-center gap-2 shrink-0">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Back to Home</span>
                        <span className="sm:hidden">Home</span>
                    </Link>

                    <Link
                        href={dashboardUrl || '/login'}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition"
                    >
                        {dashboardUrl ? 'Dashboard' : 'Sign In'}
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </div>
        </header>
    );
}
