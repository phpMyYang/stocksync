import {
    Activity,
    ArrowLeftRight,
    BarChart3,
    Barcode,
    Bell,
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
        title_fil: 'Kalusugan ng Sistema at Command Center',
        description:
            'Monitor MariaDB health, storage capacity, active sessions, queues, and maintenance mode.',
        description_fil:
            'Subaybayan ang MariaDB, espasyo ng storage, mga aktibong sesyon, queue, at maintenance mode.',
    },
    {
        match: '/admin/accounts',
        icon: UserCog,
        tone: 'blue',
        title_fil: 'Pamamahala ng mga Pangunahing Account',
        description:
            'Provision System Admin and Operations Head accounts, reset credentials, and manage access.',
        description_fil:
            'Gumawa ng System Admin at Operations Head account, mag-reset ng password, at mamahala ng access.',
    },
    {
        match: '/admin/settings',
        icon: Settings,
        tone: 'emerald',
        title_fil: 'Konpigurasyon ng Sistema at Taong Panuruan',
        description:
            'Configure school branding, receipt headers, security policies, retention, and active school years.',
        description_fil:
            'Itakda ang branding ng paaralan, header ng resibo, patakaran sa seguridad, at aktibong school year.',
    },
    {
        match: '/admin/audit-logs',
        icon: FileSpreadsheet,
        tone: 'violet',
        title_fil: 'Talaan ng Audit at System Logs',
        description:
            'Inspect immutable system-wide activity records by user, module, action, and date range.',
        description_fil:
            'Suriin ang hindi nababagong tala ng mga aktibidad ayon sa user, module, aksyon, at petsa.',
    },
    {
        match: '/admin/backups',
        icon: Database,
        tone: 'blue',
        title_fil: 'Backup at Restore ng Database (SHA-256)',
        description:
            'Create, verify, download, and restore SHA-256 checked MariaDB database snapshots.',
        description_fil:
            'Gumawa, mag-verify, mag-download, at mag-restore ng mga backup ng MariaDB na may SHA-256.',
    },
    {
        match: '/admin/recycle-bin',
        icon: Trash2,
        tone: 'rose',
        title_fil: 'Sentralisadong Recycle Bin at Data Retention',
        description:
            'Recover soft-deleted records or permanently purge archived entries past retention.',
        description_fil:
            'Ibalik ang mga naka-archive na tala o tuluyang burahin ang mga lagpas na sa retention.',
    },
    {
        match: '/admin/inspection',
        icon: Eye,
        tone: 'slate',
        title_fil: 'Read-Only na Inspeksyon ng Operasyon',
        description:
            'Read-only operational diagnostics across inventory, POS sales, requisitions, and free kits.',
        description_fil:
            'Read-only na pagsusuri ng imbentaryo, benta sa POS, mga requisition, at libreng kit.',
    },

    // Head Workspace
    {
        match: '/head/dashboard',
        icon: LayoutDashboard,
        tone: 'emerald',
        title_fil: 'Executive Dashboard ng Head',
        description:
            'Real-time overview of POS sales, inventory valuation, low-stock alerts, and pending approvals.',
        description_fil:
            'Real-time na buod ng benta sa POS, halaga ng imbentaryo, low-stock alert, at mga nakabinbing aprubasyon.',
    },
    {
        match: '/head/reports',
        icon: BarChart3,
        tone: 'blue',
        title_fil: 'Sentro ng mga Ulat at Analitiks',
        description:
            'Generate filtered operational reports, export CSV files, and print official summaries.',
        description_fil:
            'Bumuo ng mga ulat pang-operasyon, mag-export ng CSV, at mag-print ng opisyal na buod.',
    },
    {
        match: '/head/inventory/products',
        icon: Package,
        tone: 'emerald',
        title_fil: 'Master Katalogo ng mga Produkto',
        description:
            'Manage school supplies, office items, and free kit products with pricing and stock thresholds.',
        description_fil:
            'Pamahalaan ang mga school supply, gamit pang-opisina, at libreng kit kasama ang presyo at minimum stock.',
    },
    {
        match: '/head/inventory/categories',
        icon: FolderTree,
        tone: 'emerald',
        title_fil: 'Mga Kategorya ng Imbentaryo',
        description:
            'Organize catalog items into structured categories for faster lookup and reporting.',
        description_fil:
            'Ayusin ang mga produkto sa malinaw na kategorya para mas mabilis hanapin at i-ulat.',
    },
    {
        match: '/head/inventory/suppliers',
        icon: Truck,
        tone: 'blue',
        title_fil: 'Direktoryo ng mga Supplier',
        description: 'Maintain accredited vendor profiles, contact details, and delivery history.',
        description_fil:
            'Panatilihin ang talaan ng mga akreditadong supplier, detalye ng kontak, at kasaysayan ng delivery.',
    },
    {
        match: '/head/inventory/ledger',
        icon: ArrowLeftRight,
        tone: 'violet',
        title_fil: 'Digital Stock Card at Pagtanggap ng Stock-In',
        description:
            'Encode supplier stock-in deliveries and audit every inventory movement with running balances.',
        description_fil:
            'Itala ang mga bagong delivery at suriin ang bawat galaw ng imbentaryo kasama ang balanse.',
    },
    {
        match: '/head/inventory/adjustments',
        icon: SlidersHorizontal,
        tone: 'amber',
        title_fil: 'Mga Stock Adjustment at Aprubasyon',
        description:
            'Log stock corrections and review staff-submitted damaged or missing item reports.',
        description_fil:
            'Magtala ng pagwawasto sa stock at suriin ang mga ulat ng sirang o nawawalang gamit.',
    },
    {
        match: '/head/inventory/barcodes',
        icon: Barcode,
        tone: 'slate',
        title_fil: 'Napi-print na mga Barcode Sticker',
        description:
            'Customize sticker quantities and print scannable barcode sheets for active inventory.',
        description_fil:
            'Itakda ang bilang ng sticker at mag-print ng na-i-scan na barcode para sa mga produkto.',
    },
    {
        match: '/head/pos',
        icon: ShoppingCart,
        tone: 'emerald',
        title_fil: 'Pagsusuri ng POS, Void at Remittance',
        description:
            'Verify cashier cash remittances, review POS void requests, and configure your Override PIN.',
        description_fil:
            'Beripikahin ang remittance ng cashier, suriin ang mga void request, at itakda ang Override PIN.',
    },
    {
        match: '/head/departments',
        icon: Building2,
        tone: 'blue',
        title_fil: 'Direktoryo ng Departamento at mga PIN',
        description:
            'Register campus departments, rotate pickup verification PINs, and manage monthly quotas.',
        description_fil:
            'Magrehistro ng mga departamento, magpalit ng pickup PIN, at pamahalaan ang buwanang quota.',
    },
    {
        match: '/head/requisitions',
        icon: ClipboardList,
        tone: 'amber',
        title_fil: 'Aprubasyon ng Requisition ng Departamento',
        description:
            'Review department office supply requests, adjust approved quantities, and queue pickups.',
        description_fil:
            'Suriin ang mga kahilingan ng departamento, itakda ang aprubadong dami, at ihanda para sa pickup.',
    },
    {
        match: '/head/students',
        icon: GraduationCap,
        tone: 'violet',
        title_fil: 'Masterlist ng Estudyante at CSV Import',
        description:
            'Manage enrolled student records per school year and run bulk CSV masterlist imports.',
        description_fil:
            'Pamahalaan ang talaan ng mga estudyante bawat school year at mag-import gamit ang CSV.',
    },
    {
        match: '/head/free-supplies',
        icon: Gift,
        tone: 'emerald',
        title_fil: 'Mga Kampanya ng Libreng Supply Kit',
        description:
            'Build free student supply kit campaigns and track claiming progress by grade and section.',
        description_fil:
            'Bumuo ng mga kampanya ng libreng kit at subaybayan ang progreso ng pagkuha bawat baitang.',
    },
    {
        match: '/head/staff',
        icon: Users,
        tone: 'blue',
        title_fil: 'Mga Kawani at Matrix ng Pahintulot',
        description:
            'Create counter staff accounts and toggle granular module access permissions in real time.',
        description_fil:
            'Gumawa ng staff account at itakda ang mga module na maaari nilang gamitin sa real time.',
    },
    {
        match: '/head/activity-logs',
        icon: Activity,
        tone: 'emerald',
        title_fil: 'Mga Tala ng Operasyon at Aktibidad',
        description:
            'Inspect searchable operational logs across Head, Counter Staff, and Department Portal workflows.',
        description_fil:
            'Suriin ang mga tala ng operasyon ng Head, Counter Staff, at Department Portal na may search at filter.',
    },

    // Staff Workspace
    {
        match: '/staff/dashboard',
        icon: LayoutDashboard,
        tone: 'emerald',
        title_fil: 'Dashboard ng Operasyon ng Kawani',
        description:
            'Your daily sales snapshot, active POS shift status, enabled counter modules, and recent logs.',
        description_fil:
            'Buod ng iyong benta ngayong araw, estado ng POS shift, mga bukas na module, at kamakailang tala.',
    },
    {
        match: '/staff/shifts',
        icon: Clock,
        tone: 'blue',
        title_fil: 'Aking Shift at Talaan ng Transaksyon',
        description:
            'Review your shift cash declarations, remittance verification status, and past POS receipts.',
        description_fil:
            'Suriin ang iyong deklarasyon ng pera bawat shift, estado ng beripikasyon, at mga resibo sa POS.',
    },
    {
        match: '/staff/pos',
        icon: ShoppingCart,
        tone: 'emerald',
        title_fil: 'POS Counter ng School Supplies',
        description:
            'Scan barcodes, process school supply checkouts, print receipts, and manage your active cash drawer.',
        description_fil:
            'Mag-scan ng barcode, magproseso ng benta, mag-print ng resibo, at pamahalaan ang iyong cash drawer.',
    },
    {
        match: '/staff/stock-in',
        icon: PackagePlus,
        tone: 'emerald',
        title_fil: 'Pagtanggap ng Stock-In at Low-Stock Monitor',
        description:
            'Encode incoming supplier deliveries, monitor low-stock items, and submit adjustment reports.',
        description_fil:
            'Itala ang mga bagong delivery mula sa supplier, bantayan ang low stock, at mag-ulat ng adjustment.',
    },
    {
        match: '/staff/requisitions',
        icon: ClipboardList,
        tone: 'blue',
        title_fil: 'Paglabas ng Requisition ng Departamento',
        description:
            'Encode walk-in department requests, verify pickup PINs or signatures, and print issuance slips.',
        description_fil:
            'Magtala ng walk-in na kahilingan, beripikahin ang PIN o pirma, at mag-print ng issuance slip.',
    },
    {
        match: '/staff/free-supplies',
        icon: Gift,
        tone: 'violet',
        title_fil: 'Paglabas ng Libreng Supply para sa Estudyante',
        description:
            'Search by Student Number, LRN, or name to release eligible free supply kits with double-claim protection.',
        description_fil:
            'Maghanap gamit ang Student Number, LRN, o pangalan upang ibigay ang libreng supply kit na may double-claim protection.',
    },
    {
        match: '/staff/quick-guide',
        icon: BookOpen,
        tone: 'emerald',
        title_fil: 'Mabilisang Gabay ng Kawani',
        description: 'View the operational modules currently enabled for your staff account.',
        description_fil:
            'Tingnan ang mga module ng operasyon na kasalukuyang nakabukas para sa iyong account.',
    },

    // Shared Account & Support Pages
    {
        match: '/settings/profile',
        icon: UserCircle,
        tone: 'emerald',
        title_fil: 'Profile ng Account',
        description: 'Update your display name, account email address, and profile avatar.',
        description_fil: 'I-update ang iyong pangalan, email address, at larawan ng profile.',
    },
    {
        match: '/settings/password',
        icon: KeyRound,
        tone: 'amber',
        title_fil: 'Palitan ang Password',
        description:
            'Strengthen your account security by updating your StockSync sign-in password.',
        description_fil:
            'Palakasin ang seguridad ng iyong account sa pamamagitan ng pagpapalit ng password.',
    },
    {
        match: '/notifications',
        icon: Bell,
        tone: 'emerald',
        title_fil: 'Sentro ng mga Abiso',
        description:
            'Review your complete persistent notification history, filter by status or category, and manage read states.',
        description_fil:
            'Suriin ang buong kasaysayan ng iyong mga abiso, salain ayon sa estado o kategorya, at markahan bilang nabasa.',
    },
    {
        match: '/help-center',
        icon: HelpCircle,
        tone: 'blue',
        title_fil: 'Help Center at Dokumentasyon',
        description:
            'Browse role-specific workflow guides, shortcuts, and operational tips for StockSync.',
        description_fil:
            'Magbasa ng mga gabay sa proseso, shortcut, at tip para sa paggamit ng StockSync.',
    },
];

export function resolvePageMeta(url = '', locale = 'en') {
    const cleanPath = String(url || '').split('?')[0];
    const found = PAGE_META_RULES.find(
        (rule) => cleanPath === rule.match || cleanPath.startsWith(`${rule.match}/`)
    );

    if (!found) {
        return {
            icon: LayoutDashboard,
            tone: 'emerald',
            title: null,
            description:
                locale === 'fil'
                    ? 'Espasyo ng operasyon na pinapagana ng StockSync.'
                    : 'Role-isolated operational workspace powered by StockSync.',
        };
    }

    return {
        icon: found.icon,
        tone: found.tone,
        title: locale === 'fil' ? found.title_fil || null : null,
        description:
            locale === 'fil' ? found.description_fil || found.description : found.description,
    };
}
