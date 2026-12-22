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
    HelpCircle,
    KeyRound,
    LayoutDashboard,
    Package,
    PackagePlus,
    Settings,
    ShoppingCart,
    SlidersHorizontal,
    Trash2,
    Truck,
    UserCircle,
    UserCog,
    Users,
} from 'lucide-react';

const PAGE_META_RULES = [
    // Admin Workspace
    {
        match: '/admin/dashboard',
        icon: Activity,
        tone: 'emerald',
        description:
            'Monitor MariaDB health, storage capacity, active sessions, queues, and maintenance mode.',
    },
    {
        match: '/admin/accounts',
        icon: UserCog,
        tone: 'blue',
        description:
            'Provision System Admin and Operations Head accounts, reset credentials, and manage access.',
    },
    {
        match: '/admin/settings',
        icon: Settings,
        tone: 'emerald',
        description:
            'Configure school branding, receipt headers, security policies, retention, and active school years.',
    },
    {
        match: '/admin/audit-logs',
        icon: FileSpreadsheet,
        tone: 'violet',
        description:
            'Inspect immutable system-wide activity records by user, module, action, and date range.',
    },
    {
        match: '/admin/backups',
        icon: Database,
        tone: 'blue',
        description:
            'Create, verify, download, and restore SHA-256 checked MariaDB database snapshots.',
    },
    {
        match: '/admin/recycle-bin',
        icon: Trash2,
        tone: 'rose',
        description:
            'Recover soft-deleted records or permanently purge archived entries past retention.',
    },
    {
        match: '/admin/inspection',
        icon: Eye,
        tone: 'slate',
        description:
            'Read-only operational diagnostics across inventory, POS sales, requisitions, and free kits.',
    },

    // Head Workspace
    {
        match: '/head/dashboard',
        icon: LayoutDashboard,
        tone: 'emerald',
        description:
            'Real-time overview of POS sales, inventory valuation, low-stock alerts, and pending approvals.',
    },
    {
        match: '/head/reports',
        icon: BarChart3,
        tone: 'blue',
        description:
            'Generate filtered operational reports, export CSV files, and print official summaries.',
    },
    {
        match: '/head/inventory/products',
        icon: Package,
        tone: 'emerald',
        description:
            'Manage school supplies, office items, and free kit products with pricing and stock thresholds.',
    },
    {
        match: '/head/inventory/categories',
        icon: FolderTree,
        tone: 'emerald',
        description:
            'Organize catalog items into structured categories for faster lookup and reporting.',
    },
    {
        match: '/head/inventory/suppliers',
        icon: Truck,
        tone: 'blue',
        description: 'Maintain accredited vendor profiles, contact details, and delivery history.',
    },
    {
        match: '/head/inventory/ledger',
        icon: ArrowLeftRight,
        tone: 'violet',
        description:
            'Encode supplier stock-in deliveries and audit every inventory movement with running balances.',
    },
    {
        match: '/head/inventory/adjustments',
        icon: SlidersHorizontal,
        tone: 'amber',
        description:
            'Log stock corrections and review staff-submitted damaged or missing item reports.',
    },
    {
        match: '/head/inventory/barcodes',
        icon: Barcode,
        tone: 'slate',
        description:
            'Customize sticker quantities and print scannable barcode sheets for active inventory.',
    },
    {
        match: '/head/pos',
        icon: ShoppingCart,
        tone: 'emerald',
        description:
            'Verify cashier cash remittances, review POS void requests, and configure your Override PIN.',
    },
    {
        match: '/head/departments',
        icon: Building2,
        tone: 'blue',
        description:
            'Register campus departments, rotate pickup verification PINs, and manage monthly quotas.',
    },
    {
        match: '/head/requisitions',
        icon: ClipboardList,
        tone: 'amber',
        description:
            'Review department office supply requests, adjust approved quantities, and queue pickups.',
    },
    {
        match: '/head/students',
        icon: GraduationCap,
        tone: 'violet',
        description:
            'Manage enrolled student records per school year and run bulk CSV masterlist imports.',
    },
    {
        match: '/head/free-supplies',
        icon: Gift,
        tone: 'emerald',
        description:
            'Build free student supply kit campaigns and track claiming progress by grade and section.',
    },
    {
        match: '/head/staff',
        icon: Users,
        tone: 'blue',
        description:
            'Create counter staff accounts and toggle granular module access permissions in real time.',
    },

    // Staff Workspace
    {
        match: '/staff/dashboard',
        icon: LayoutDashboard,
        tone: 'emerald',
        description:
            'Your daily sales snapshot, active POS shift status, enabled counter modules, and recent logs.',
    },
    {
        match: '/staff/shifts',
        icon: Clock,
        tone: 'blue',
        description:
            'Review your shift cash declarations, remittance verification status, and past POS receipts.',
    },
    {
        match: '/staff/pos',
        icon: ShoppingCart,
        tone: 'emerald',
        description:
            'Scan barcodes, process school supply checkouts, print receipts, and manage your active cash drawer.',
    },
    {
        match: '/staff/stock-in',
        icon: PackagePlus,
        tone: 'emerald',
        description:
            'Encode incoming supplier deliveries, monitor low-stock items, and submit adjustment reports.',
    },
    {
        match: '/staff/requisitions',
        icon: ClipboardList,
        tone: 'blue',
        description:
            'Encode walk-in department requests, verify pickup PINs or signatures, and print issuance slips.',
    },
    {
        match: '/staff/free-supplies',
        icon: Gift,
        tone: 'violet',
        description:
            'Scan Student IDs or LRNs to release eligible free supply kits with double-claim protection.',
    },
    {
        match: '/staff/quick-guide',
        icon: BookOpen,
        tone: 'emerald',
        description: 'View the operational modules currently enabled for your staff account.',
    },

    // Shared Account & Support Pages
    {
        match: '/settings/profile',
        icon: UserCircle,
        tone: 'emerald',
        description: 'Update your display name, account email address, and profile avatar.',
    },
    {
        match: '/settings/password',
        icon: KeyRound,
        tone: 'amber',
        description:
            'Strengthen your account security by updating your StockSync sign-in password.',
    },
    {
        match: '/help-center',
        icon: HelpCircle,
        tone: 'blue',
        description:
            'Browse role-specific workflow guides, shortcuts, and operational tips for StockSync.',
    },
];

export function resolvePageMeta(url = '') {
    const cleanPath = String(url || '').split('?')[0];
    const found = PAGE_META_RULES.find(
        (rule) => cleanPath === rule.match || cleanPath.startsWith(`${rule.match}/`)
    );
    return (
        found || {
            icon: LayoutDashboard,
            tone: 'emerald',
            description: 'Role-isolated operational workspace powered by StockSync.',
        }
    );
}
