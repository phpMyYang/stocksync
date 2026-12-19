import { useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import FlashToaster from '../components/FlashToaster';
import LegalFooterLinks from '../components/legal/LegalFooterLinks';
import { useRealtimeEvents } from '../hooks/use-realtime-events';
import { useNavigationLoading } from '../hooks/use-navigation-loading';
import { WorkspacePageSkeleton } from '../components/ui/Skeleton';

export default function AppLayout({ title = 'Dashboard', children }) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { url, props } = usePage();
    const user = props.auth?.user;
    const perms = props.auth?.permissions || {};
    const role = user?.role;
    const dashboardHref =
        role === 'admin'
            ? '/admin/dashboard'
            : role === 'head'
              ? '/head/dashboard'
              : '/staff/dashboard';

    useRealtimeEvents(user);
    const { isNavigating, isWorkspaceTarget } = useNavigationLoading();
    const isWorkspaceLoading = isNavigating && isWorkspaceTarget;

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768) {
                setMobileMenuOpen(false);
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const navItems = [];

    if (role === 'admin') {
        navItems.push(
            { label: 'System Health', href: '/admin/dashboard' },
            { label: 'Core Accounts', href: '/admin/accounts' },
            { label: 'Settings & School Year', href: '/admin/settings' },
            { label: 'Audit Trail', href: '/admin/audit-logs' },
            { label: 'DB Backups', href: '/admin/backups' },
            { label: 'Recycle Bin', href: '/admin/recycle-bin' },
            { label: 'Support Inspection', href: '/admin/inspection' }
        );
    } else if (role === 'head') {
        navItems.push(
            { label: 'Head Dashboard', href: '/head/dashboard' },
            { label: 'Reports & Analytics', href: '/head/reports' },
            { label: 'Master Catalog', href: '/head/inventory/products' },
            { label: 'Categories', href: '/head/inventory/categories' },
            { label: 'Suppliers', href: '/head/inventory/suppliers' },
            { label: 'Stock Card Ledger', href: '/head/inventory/ledger' },
            { label: 'Stock Adjustments', href: '/head/inventory/adjustments' },
            { label: 'Barcode Labels', href: '/head/inventory/barcodes' },
            { label: 'POS & Remittance', href: '/head/pos' },
            { label: 'Departments', href: '/head/departments' },
            { label: 'Dept Requisitions', href: '/head/requisitions' },
            { label: 'Student Masterlist', href: '/head/students' },
            { label: 'Free Supply Kits', href: '/head/free-supplies' },
            { label: 'Staff & Permissions', href: '/head/staff' }
        );
    } else {
        navItems.push(
            { label: 'Staff Dashboard', href: '/staff/dashboard' },
            { label: 'My Shift & Logs', href: '/staff/shifts' }
        );
        if (perms.can_access_pos) {
            navItems.push({ label: 'POS Counter', href: '/staff/pos' });
        }
        if (perms.can_stock_in) {
            navItems.push({ label: 'Stock-In & Low Stock', href: '/staff/stock-in' });
        }
        if (perms.can_release_dept_requisitions || perms.can_encode_dept_requisitions) {
            navItems.push({ label: 'Dept Requisitions', href: '/staff/requisitions' });
        }
        if (perms.can_release_free_supplies) {
            navItems.push({ label: 'Free Kit Releasing', href: '/staff/free-supplies' });
        }
        navItems.push({ label: 'Quick Guide', href: '/staff/quick-guide' });
    }

    const accountItems = [
        { label: 'Profile', href: '/settings/profile' },
        { label: 'Change Password', href: '/settings/password' },
    ];

    const isActive = (href) =>
        url === href || url.startsWith(`${href}?`) || url.startsWith(`${href}/`);

    const logout = () => {
        router.post('/logout');
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f4faf5] text-slate-900 print:bg-white">
            <FlashToaster />

            <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-emerald-100 print:hidden">
                <div className="h-full max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            className="md:hidden inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-sm font-medium text-emerald-800"
                            aria-label="Toggle navigation menu"
                        >
                            {mobileMenuOpen ? '✕' : '☰'}
                        </button>

                        <Link
                            href={dashboardHref}
                            className="flex items-center gap-2 font-bold text-lg tracking-tight text-slate-900"
                        >
                            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 text-xs font-extrabold">
                                SS
                            </span>
                            <span>
                                Stock<span className="text-emerald-600">Sync</span>
                            </span>
                        </Link>
                    </div>

                    <div className="flex items-center gap-3">
                        {user && (
                            <div className="hidden sm:flex items-center gap-2 text-xs">
                                <span className="font-medium text-slate-700">{user.name}</span>
                                <span className="uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                    {role}
                                </span>
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={logout}
                            className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                            Sign Out
                        </button>
                    </div>
                </div>
            </header>

            <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row gap-6 print:max-w-none print:p-0">
                <aside
                    className={`${
                        mobileMenuOpen ? 'block' : 'hidden'
                    } md:block w-full md:w-60 shrink-0 rounded-xl bg-white border border-emerald-100 p-4 h-fit space-y-5 print:hidden`}
                >
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                            Workspace
                        </p>
                        <nav className="space-y-1">
                            {navItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`block px-3 py-2 rounded-lg text-sm font-medium transition ${
                                        isActive(item.href)
                                            ? 'bg-emerald-600 text-white shadow-xs'
                                            : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                            Account
                        </p>
                        <nav className="space-y-1">
                            {accountItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className={`block px-3 py-2 rounded-lg text-sm font-medium transition ${
                                        isActive(item.href)
                                            ? 'bg-emerald-600 text-white shadow-xs'
                                            : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                    }`}
                                >
                                    {item.label}
                                </Link>
                            ))}
                        </nav>
                    </div>
                </aside>

                <main className="flex-1 min-w-0">
                    {isWorkspaceLoading ? (
                        <WorkspacePageSkeleton />
                    ) : (
                        <>
                            <div className="mb-5 print:hidden">
                                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                                    {title}
                                </h1>
                            </div>
                            {children}
                        </>
                    )}
                </main>
            </div>

            <footer className="border-t border-emerald-100 bg-white py-4 text-center text-xs text-slate-500 print:hidden">
                <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <span>© {new Date().getFullYear()} StockSync. All rights reserved.</span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
