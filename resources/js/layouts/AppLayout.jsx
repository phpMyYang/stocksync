import { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Menu, Package, X } from 'lucide-react';
import FlashToaster from '@/components/FlashToaster';
import { PageSkeleton } from '@/components/ui/Skeleton';
import { useMobile } from '@/hooks/use-mobile';

export default function AppLayout({ title = 'Dashboard', children }) {
    const isMobile = useMobile();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [navigating, setNavigating] = useState(false);

    useEffect(() => {
        const stopStart = router.on('start', () => setNavigating(true));
        const stopFinish = router.on('finish', () => setNavigating(false));
        return () => {
            stopStart();
            stopFinish();
        };
    }, []);

    useEffect(() => {
        if (!isMobile) setSidebarOpen(false);
    }, [isMobile]);

    return (
        <div className="flex min-h-screen flex-col bg-[#ECFAE5]/40">
            <FlashToaster />

            <header className="sticky top-0 z-30 border-b border-[#DDF6D2] bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen((prev) => !prev)}
                            className="rounded-lg p-2 text-slate-600 hover:bg-[#ECFAE5] md:hidden"
                            aria-label="Toggle Menu"
                        >
                            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                        <Link href="/" className="flex items-center gap-2 font-bold text-slate-900">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DDF6D2] text-emerald-700">
                                <Package className="h-5 w-5" />
                            </span>
                            <span className="text-lg">
                                Stock<span className="text-emerald-700">Sync</span>
                            </span>
                        </Link>
                    </div>
                    <span className="rounded-full bg-[#DDF6D2] px-3 py-1 text-xs font-semibold text-emerald-900">
                        v2 Foundation
                    </span>
                </div>
            </header>

            <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
                <aside
                    className={`${
                        sidebarOpen ? 'block' : 'hidden'
                    } fixed inset-y-16 left-0 z-20 w-64 border-r border-[#DDF6D2] bg-white p-4 md:static md:block md:rounded-xl md:border md:shadow-xs`}
                >
                    <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Navigation
                    </p>
                    <nav className="space-y-1 text-sm font-medium">
                        <Link
                            href="/"
                            className="block rounded-lg bg-[#ECFAE5] px-3 py-2 text-emerald-900"
                        >
                            Overview
                        </Link>
                    </nav>
                </aside>

                <main className="min-w-0 flex-1">
                    <h1 className="mb-4 text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
                    {navigating ? <PageSkeleton /> : children}
                </main>
            </div>

            <footer className="mt-auto border-t border-[#DDF6D2] bg-white py-4 text-center text-xs text-slate-500">
                &copy; {new Date().getFullYear()}{' '}
                <strong className="text-slate-800">
                    Stock<span className="text-emerald-700">Sync</span>
                </strong>
                . All rights reserved.
            </footer>
        </div>
    );
}
