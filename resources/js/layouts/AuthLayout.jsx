import { Link } from '@inertiajs/react';
import FlashToaster from '../components/FlashToaster';
import LegalFooterLinks from '../components/legal/LegalFooterLinks';

export default function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="min-h-screen bg-[#f4faf5] text-slate-900 flex flex-col justify-between">
            <FlashToaster />

            <header className="w-full border-b border-emerald-100 bg-white/90 backdrop-blur">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
                    <Link href="/" className="flex items-center gap-2.5">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white font-bold text-sm">
                            SS
                        </span>
                        <span className="text-lg font-bold tracking-tight text-slate-900">
                            Stock<span className="text-emerald-600">Sync</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/"
                            className="text-xs font-semibold text-slate-600 hover:text-emerald-700 transition"
                        >
                            ← Home
                        </Link>
                        <span className="hidden sm:inline-block text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            v2 Operations Portal
                        </span>
                    </div>
                </div>
            </header>

            <main className="flex-1 flex items-center justify-center px-4 py-10">
                <div className="w-full max-w-md rounded-2xl bg-white border border-emerald-100 shadow-sm p-6 sm:p-8">
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
                        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
                    </div>
                    {children}
                </div>
            </main>

            <footer className="py-4 text-center text-xs text-slate-500">
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4">
                    <span>© {new Date().getFullYear()} StockSync. All rights reserved.</span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
