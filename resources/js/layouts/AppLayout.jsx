import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    Activity,
    ArrowLeftRight,
    BarChart3,
    Barcode,
    BookOpen,
    Building2,
    ChevronsLeft,
    ChevronsRight,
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
import GlobalSearchModal from '../components/layout/GlobalSearchModal';
import SidebarUserMenu from '../components/layout/SidebarUserMenu';
import { useRealtimeEvents } from '../hooks/use-realtime-events';
import { useNavigationLoading } from '../hooks/use-navigation-loading';
import { WorkspacePageSkeleton } from '../components/ui/Skeleton';
import ErrorBoundary from '../components/ui/ErrorBoundary';
import { resolvePageMeta } from '../lib/pageMeta';
import { usePreferences } from '../contexts/PreferencesContext';

const SIDEBAR_STORAGE_KEY = 'stocksync_sidebar_collapsed';

const HEADER_TONE_STYLES = {
    emerald:
        'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-600/20',
    blue: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm shadow-blue-600/20',
    amber: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20',
    violet: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-600/20',
    rose: 'bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-sm shadow-rose-600/20',
    slate: 'bg-gradient-to-br from-slate-700 to-slate-800 text-white shadow-sm shadow-slate-800/15',
};

export default function AppLayout({
    title = 'Dashboard',
    description = '',
    icon: customIcon = null,
    headerTone = null,
    children,
}) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    });

    const { url, props } = usePage();
    const { locale, t } = usePreferences();
    const user = props.auth?.user;
    const sessionHash = props.auth?.session_hash || null;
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

    useRealtimeEvents(user, sessionHash);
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

    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const toggleSidebarCollapsed = () => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
            return next;
        });
    };

    const navItems = [];

    if (role === 'admin') {
        navItems.push(
            { label: t('nav.admin.dashboard'), href: '/admin/dashboard', icon: Activity },
            { label: t('nav.admin.accounts'), href: '/admin/accounts', icon: UserCog },
            { label: t('nav.admin.settings'), href: '/admin/settings', icon: Settings },
            { label: t('nav.admin.audit_logs'), href: '/admin/audit-logs', icon: FileSpreadsheet },
            { label: t('nav.admin.backups'), href: '/admin/backups', icon: Database },
            { label: t('nav.admin.recycle_bin'), href: '/admin/recycle-bin', icon: Trash2 },
            { label: t('nav.admin.inspection'), href: '/admin/inspection', icon: Eye }
        );
    } else if (role === 'head') {
        navItems.push(
            { label: t('nav.head.dashboard'), href: '/head/dashboard', icon: LayoutDashboard },
            { label: t('nav.head.reports'), href: '/head/reports', icon: BarChart3 },
            { label: t('nav.head.products'), href: '/head/inventory/products', icon: Package },
            {
                label: t('nav.head.categories'),
                href: '/head/inventory/categories',
                icon: FolderTree,
            },
            { label: t('nav.head.suppliers'), href: '/head/inventory/suppliers', icon: Truck },
            { label: t('nav.head.ledger'), href: '/head/inventory/ledger', icon: ArrowLeftRight },
            {
                label: t('nav.head.adjustments'),
                href: '/head/inventory/adjustments',
                icon: SlidersHorizontal,
            },
            { label: t('nav.head.barcodes'), href: '/head/inventory/barcodes', icon: Barcode },
            { label: t('nav.head.pos'), href: '/head/pos', icon: ShoppingCart },
            { label: t('nav.head.departments'), href: '/head/departments', icon: Building2 },
            { label: t('nav.head.requisitions'), href: '/head/requisitions', icon: ClipboardList },
            { label: t('nav.head.students'), href: '/head/students', icon: GraduationCap },
            { label: t('nav.head.free_supplies'), href: '/head/free-supplies', icon: Gift },
            { label: t('nav.head.staff'), href: '/head/staff', icon: Users },
            { label: t('nav.head.activity_logs'), href: '/head/activity-logs', icon: Activity }
        );
    } else if (role === 'staff') {
        navItems.push(
            { label: t('nav.staff.dashboard'), href: '/staff/dashboard', icon: LayoutDashboard },
            { label: t('nav.staff.shifts'), href: '/staff/shifts', icon: Clock }
        );
        if (perms.can_access_pos) {
            navItems.push({ label: t('nav.staff.pos'), href: '/staff/pos', icon: ShoppingCart });
        }
        if (perms.can_stock_in) {
            navItems.push({
                label: t('nav.staff.stock_in'),
                href: '/staff/stock-in',
                icon: PackagePlus,
            });
        }
        if (perms.can_release_dept_requisitions || perms.can_encode_dept_requisitions) {
            navItems.push({
                label: t('nav.head.requisitions'),
                href: '/staff/requisitions',
                icon: ClipboardList,
            });
        }
        if (perms.can_release_free_supplies) {
            navItems.push({
                label: t('nav.staff.free_supplies'),
                href: '/staff/free-supplies',
                icon: Gift,
            });
        }
        navItems.push({
            label: t('nav.staff.quick_guide'),
            href: '/staff/quick-guide',
            icon: BookOpen,
        });
    }

    const isActive = (href) =>
        url === href || url.startsWith(`${href}?`) || url.startsWith(`${href}/`);

    const isCollapsed = sidebarCollapsed && !mobileMenuOpen;
    const pageMeta = resolvePageMeta(url, locale);
    const resolvedTitle = pageMeta.title || title;
    const PageIcon = customIcon || pageMeta.icon;
    const pageDescription = description || pageMeta.description;
    const pageToneStyle =
        HEADER_TONE_STYLES[headerTone || pageMeta.tone] || HEADER_TONE_STYLES.emerald;

    return (
        <div className="min-h-screen flex flex-col bg-[#f4faf5] text-slate-900 print:block print:min-h-0 print:bg-white">
            <Head title={resolvedTitle} />
            <FlashToaster />

            <WorkspaceNavbar
                dashboardHref={dashboardHref}
                schoolName={schoolName}
                schoolLogo={schoolLogo}
                mobileMenuOpen={mobileMenuOpen}
                onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
                onOpenSearch={() => setSearchOpen(true)}
            />

            <GlobalSearchModal
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                navItems={navItems}
            />

            <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col md:flex-row gap-6 print:block print:max-w-none print:p-0 print:gap-0">
                <aside
                    className={`${
                        mobileMenuOpen ? 'flex' : 'hidden'
                    } relative md:flex flex-col justify-between w-full shrink-0 rounded-2xl bg-white border border-emerald-100 md:sticky md:top-20 md:max-h-[calc(100vh-6.5rem)] transition-[width,padding] duration-200 ease-in-out print:hidden ${
                        isCollapsed ? 'md:w-[76px] p-3' : 'md:w-64 p-4'
                    }`}
                >
                    <button
                        type="button"
                        onClick={toggleSidebarCollapsed}
                        aria-label={isCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
                        title={isCollapsed ? t('sidebar.expand') : t('sidebar.collapse')}
                        className="hidden md:inline-flex items-center justify-center h-7 w-7 rounded-full border border-emerald-200 bg-white text-emerald-700 shadow-sm hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 transition cursor-pointer absolute -right-3.5 top-4 z-20"
                    >
                        {isCollapsed ? (
                            <ChevronsRight className="h-3.5 w-3.5" />
                        ) : (
                            <ChevronsLeft className="h-3.5 w-3.5" />
                        )}
                    </button>

                    <div className="min-h-0 flex-1 overflow-y-auto pr-0.5 pb-4">
                        {isCollapsed ? (
                            <div
                                className="mx-auto my-2 h-px w-7 bg-emerald-100"
                                aria-hidden="true"
                            />
                        ) : (
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                                {t('sidebar.workspace')}
                            </p>
                        )}
                        <nav className="space-y-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                const active = isActive(item.href);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        title={isCollapsed ? item.label : undefined}
                                        aria-label={isCollapsed ? item.label : undefined}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center rounded-xl text-xs sm:text-sm font-medium transition ${
                                            isCollapsed
                                                ? 'justify-center px-2 py-2.5'
                                                : 'gap-2.5 px-3 py-2'
                                        } ${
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
                                        {!isCollapsed && (
                                            <span className="truncate">{item.label}</span>
                                        )}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <SidebarUserMenu
                        user={user}
                        currentUrl={url}
                        collapsed={isCollapsed}
                        onNavigate={() => setMobileMenuOpen(false)}
                    />
                </aside>

                <main className="flex-1 min-w-0">
                    {isWorkspaceLoading ? (
                        <WorkspacePageSkeleton />
                    ) : (
                        <>
                            <div className="mb-5 flex items-start gap-3.5 rounded-2xl bg-white/90 border border-emerald-100/90 px-4 sm:px-5 py-4 shadow-2xs print:hidden">
                                {PageIcon && (
                                    <span
                                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${pageToneStyle}`}
                                    >
                                        <PageIcon className="h-5 w-5" />
                                    </span>
                                )}
                                <div className="min-w-0 flex-1">
                                    <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight">
                                        {resolvedTitle}
                                    </h1>
                                    {pageDescription && (
                                        <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                                            {pageDescription}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <ErrorBoundary
                                variant="module"
                                resetKey={url}
                                locale={locale}
                                moduleName={resolvedTitle}
                                dashboardHref={dashboardHref}
                            >
                                {children}
                            </ErrorBoundary>
                        </>
                    )}
                </main>
            </div>

            <footer className="border-t border-emerald-100 bg-white py-4 text-center text-xs text-slate-500 print:hidden">
                <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <span>
                        © {new Date().getFullYear()} {schoolName}. {t('footer.powered_by')}
                    </span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
