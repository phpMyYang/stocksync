import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeftRight,
    BarChart3,
    Barcode,
    BookOpen,
    Building2,
    ClipboardList,
    Clock,
    Database,
    Eye,
    FileSpreadsheet,
    FolderTree,
    Gift,
    GraduationCap,
    LayoutDashboard,
    Package,
    PackagePlus,
    Settings,
    ShoppingCart,
    SlidersHorizontal,
    Trash2,
    Truck,
    UserCog,
    Users,
} from 'lucide-react';
import FlashToaster from '../components/FlashToaster';
import LegalFooterLinks from '../components/legal/LegalFooterLinks';
import WorkspaceNavbar from '../components/layout/WorkspaceNavbar';
import SidebarUserMenu from '../components/layout/SidebarUserMenu';
import { useRealtimeEvents } from '../hooks/use-realtime-events';
import { useNavigationLoading } from '../hooks/use-navigation-loading';
import { WorkspacePageSkeleton } from '../components/ui/Skeleton';

export default function AppLayout({ title = 'Dashboard', children }) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const { url, props } = usePage();
    const user = props.auth?.user;
    const perms = props.auth?.permissions || {};
    const role = user?.role;
    const schoolName = props.schoolName || 'StockSync Academy';
    const schoolLogo = props.schoolLogo || null;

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
            { label: 'System Health', href: '/admin/dashboard', icon: Activity },
            { label: 'Core Accounts', href: '/admin/accounts', icon: UserCog },
            { label: 'Settings & School Year', href: '/admin/settings', icon: Settings },
            { label: 'Audit Trail', href: '/admin/audit-logs', icon: FileSpreadsheet },
            { label: 'DB Backups', href: '/admin/backups', icon: Database },
            { label: 'Recycle Bin', href: '/admin/recycle-bin', icon: Trash2 },
            { label: 'Support Inspection', href: '/admin/inspection', icon: Eye }
        );
    } else if (role === 'head') {
        navItems.push(
            { label: 'Head Dashboard', href: '/head/dashboard', icon: LayoutDashboard },
            { label: 'Reports & Analytics', href: '/head/reports', icon: BarChart3 },
            { label: 'Master Catalog', href: '/head/inventory/products', icon: Package },
            { label: 'Categories', href: '/head/inventory/categories', icon: FolderTree },
            { label: 'Suppliers', href: '/head/inventory/suppliers', icon: Truck },
            { label: 'Stock Card Ledger', href: '/head/inventory/ledger', icon: ArrowLeftRight },
            {
                label: 'Stock Adjustments',
                href: '/head/inventory/adjustments',
                icon: SlidersHorizontal,
            },
            { label: 'Barcode Labels', href: '/head/inventory/barcodes', icon: Barcode },
            { label: 'POS & Remittance', href: '/head/pos', icon: ShoppingCart },
            { label: 'Departments', href: '/head/departments', icon: Building2 },
            { label: 'Dept Requisitions', href: '/head/requisitions', icon: ClipboardList },
            { label: 'Student Masterlist', href: '/head/students', icon: GraduationCap },
            { label: 'Free Supply Kits', href: '/head/free-supplies', icon: Gift },
            { label: 'Staff & Permissions', href: '/head/staff', icon: Users }
        );
    } else {
        navItems.push(
            { label: 'Staff Dashboard', href: '/staff/dashboard', icon: LayoutDashboard },
            { label: 'My Shift & Logs', href: '/staff/shifts', icon: Clock }
        );
        if (perms.can_access_pos) {
            navItems.push({ label: 'POS Counter', href: '/staff/pos', icon: ShoppingCart });
        }
        if (perms.can_stock_in) {
            navItems.push({
                label: 'Stock-In & Low Stock',
                href: '/staff/stock-in',
                icon: PackagePlus,
            });
        }
        if (perms.can_release_dept_requisitions || perms.can_encode_dept_requisitions) {
            navItems.push({
                label: 'Dept Requisitions',
                href: '/staff/requisitions',
                icon: ClipboardList,
            });
        }
        if (perms.can_release_free_supplies) {
            navItems.push({
                label: 'Free Kit Releasing',
                href: '/staff/free-supplies',
                icon: Gift,
            });
        }
        navItems.push({ label: 'Quick Guide', href: '/staff/quick-guide', icon: BookOpen });
    }

    const isActive = (href) =>
        url === href || url.startsWith(`${href}?`) || url.startsWith(`${href}/`);

    return (
        <div className="min-h-screen flex flex-col bg-[#f4faf5] text-slate-900 print:bg-white">
            <FlashToaster />

            <WorkspaceNavbar
                dashboardHref={dashboardHref}
                schoolName={schoolName}
                schoolLogo={schoolLogo}
                mobileMenuOpen={mobileMenuOpen}
                onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
            />

            <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row gap-6 print:max-w-none print:p-0">
                <aside
                    className={`${
                        mobileMenuOpen ? 'flex' : 'hidden'
                    } md:flex flex-col justify-between w-full md:w-64 shrink-0 rounded-2xl bg-white border border-emerald-100 p-4 md:sticky md:top-20 md:max-h-[calc(100vh-6.5rem)] print:hidden`}
                >
                    <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 pb-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                            Workspace
                        </p>
                        <nav className="space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
                                            active
                                                ? 'bg-emerald-600 text-white shadow-xs'
                                                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                                        }`}
                                    >
                                        <Icon
                                            className={`h-4 w-4 shrink-0 ${
                                                active ? 'text-white' : 'text-emerald-600/80'
                                            }`}
                                        />
                                        <span className="truncate">{item.label}</span>
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <SidebarUserMenu
                        user={user}
                        currentUrl={url}
                        onNavigate={() => setMobileMenuOpen(false)}
                    />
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
                    <span>
                        © {new Date().getFullYear()} {schoolName}. Powered by StockSync.
                    </span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
