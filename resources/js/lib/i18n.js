import { PUBLIC_LANDING_TRANSLATIONS } from './locales/publicLanding';
import { PUBLIC_AUTH_TRANSLATIONS } from './locales/publicAuth';
import { STAFF_POS_TRANSLATIONS } from './locales/staffPos';
import { STAFF_OPS_TRANSLATIONS } from './locales/staffOps';
import { STAFF_FREE_TRANSLATIONS } from './locales/staffFree';
import { HEAD_CORE_TRANSLATIONS } from './locales/headCore';
import { HEAD_INVENTORY_TRANSLATIONS } from './locales/headInventory';
import { HEAD_OPS_TRANSLATIONS } from './locales/headOps';
import { HEAD_PEOPLE_TRANSLATIONS } from './locales/headPeople';
import { ADMIN_CORE_TRANSLATIONS } from './locales/adminCore';
import { ADMIN_SETTINGS_TRANSLATIONS } from './locales/adminSettings';
import { ADMIN_OPS_TRANSLATIONS } from './locales/adminOps';
import { NOTIFICATION_TRANSLATIONS } from './locales/notifications';

export const LOCALE_OPTIONS = [
    { value: 'en', short: 'EN', label: 'English', native: 'English (US)' },
    { value: 'fil', short: 'FIL', label: 'Filipino', native: 'Filipino (PH)' },
];

export const THEME_OPTIONS = [
    { value: 'light', labelKey: 'theme.light' },
    { value: 'dark', labelKey: 'theme.dark' },
    { value: 'system', labelKey: 'theme.system' },
];

export const TRANSLATIONS = {
    en: {
        ...PUBLIC_LANDING_TRANSLATIONS.en,
        ...PUBLIC_AUTH_TRANSLATIONS.en,
        ...STAFF_POS_TRANSLATIONS.en,
        ...STAFF_OPS_TRANSLATIONS.en,
        ...STAFF_FREE_TRANSLATIONS.en,
        ...HEAD_CORE_TRANSLATIONS.en,
        ...HEAD_INVENTORY_TRANSLATIONS.en,
        ...HEAD_OPS_TRANSLATIONS.en,
        ...HEAD_PEOPLE_TRANSLATIONS.en,
        ...ADMIN_CORE_TRANSLATIONS.en,
        ...ADMIN_SETTINGS_TRANSLATIONS.en,
        ...ADMIN_OPS_TRANSLATIONS.en,
        ...NOTIFICATION_TRANSLATIONS.en,

        // Navbar & Controls
        'navbar.search_placeholder': 'Search workspace...',
        'navbar.search_title': 'Global search (Ctrl + K)',
        'navbar.language_title': 'Switch language',
        'navbar.language_heading': 'Interface Language',
        'navbar.theme_title': 'Switch appearance theme',
        'navbar.theme_heading': 'Appearance Theme',
        'navbar.notifications_soon': 'Notifications (Coming soon)',
        'navbar.toggle_menu': 'Toggle navigation menu',

        // Landing Navbar
        'landing.nav.home': 'Home',
        'landing.nav.modules': 'Modules',
        'landing.nav.workflow': 'Workflow',
        'landing.nav.roles': 'Roles',
        'landing.nav.faq': 'FAQ',
        'landing.nav.dept_portal': 'Dept Portal',
        'landing.nav.sign_in': 'Sign In',
        'landing.nav.dashboard': 'Dashboard',

        // Portal & Auth Chrome
        'portal.subtitle_suffix': 'Department Portal',
        'portal.back_home': 'Back to Home',
        'portal.home_short': 'Home',
        'auth.badge': 'v2 Operations Portal',
        'auth.rights': 'All rights reserved.',

        // Theme labels
        'theme.light': 'Light',
        'theme.dark': 'Dark',
        'theme.system': 'System',

        // Sidebar & Roles
        'sidebar.workspace': 'Workspace',
        'sidebar.expand': 'Expand sidebar',
        'sidebar.collapse': 'Collapse sidebar',
        'role.admin': 'System Admin',
        'role.head': 'Operations Head',
        'role.staff': 'Staff',

        // Nav Items
        'nav.admin.dashboard': 'System Health',
        'nav.admin.accounts': 'Core Accounts',
        'nav.admin.settings': 'Settings & School Year',
        'nav.admin.audit_logs': 'Audit Trail',
        'nav.admin.backups': 'DB Backups',
        'nav.admin.recycle_bin': 'Recycle Bin',
        'nav.admin.inspection': 'Support Inspection',

        'nav.head.dashboard': 'Head Dashboard',
        'nav.head.reports': 'Reports & Analytics',
        'nav.head.products': 'Master Catalog',
        'nav.head.categories': 'Categories',
        'nav.head.suppliers': 'Suppliers',
        'nav.head.ledger': 'Stock Card Ledger',
        'nav.head.adjustments': 'Stock Adjustments',
        'nav.head.barcodes': 'Barcode Labels',
        'nav.head.pos': 'POS & Remittance',
        'nav.head.departments': 'Departments',
        'nav.head.requisitions': 'Dept Requisitions',
        'nav.head.students': 'Student Masterlist',
        'nav.head.free_supplies': 'Free Supply Kits',
        'nav.head.staff': 'Staff & Permissions',

        'nav.staff.dashboard': 'Staff Dashboard',
        'nav.staff.shifts': 'My Shift & Logs',
        'nav.staff.pos': 'POS Counter',
        'nav.staff.stock_in': 'Stock-In & Low Stock',
        'nav.staff.requisitions': 'Dept Requisitions',
        'nav.staff.free_supplies': 'Free Kit Releasing',
        'nav.staff.quick_guide': 'Quick Guide',

        // User Menu & Logout
        'menu.profile': 'Profile',
        'menu.password': 'Change Password',
        'menu.help': 'Help Center & Docs',
        'menu.sign_out': 'Sign Out',
        'logout.title': 'Sign Out of StockSync?',
        'logout.message': 'You will be logged out of your current workspace session.',
        'logout.confirm': 'Yes, Sign Out',
        'logout.account': 'Account',
        'logout.role': 'Role',

        // Global Search Palette
        'search.placeholder':
            'Search modules, products, SKU, students, receipts, or requisitions...',
        'search.recent': 'Recent Visits',
        'search.matching_modules': 'Matching Modules & Pages',
        'search.quick_nav': 'Quick Navigation',
        'search.badge_module': 'Module',
        'search.badge_recent': 'Recent',
        'search.empty_title': 'No results for "{query}"',
        'search.empty_desc':
            'Try searching by product name, SKU, barcode, student LRN, requisition reference, or module name.',
        'search.clear': 'Clear Search',
        'search.hint_navigate': 'Navigate',
        'search.hint_open': 'Open',
        'search.hint_close': 'Close',
        'search.min_chars': 'Type at least 2 characters to search live records',
        'search.searching': 'Searching workspace...',
        'search.found_count': '{count} {{count|result|results}} found',

        // Table & Pagination
        'table.selected': 'selected',
        'table.clear': 'Clear',
        'pagination.rows': 'Rows:',
        'pagination.showing': 'Showing',
        'pagination.of': 'of',
        'pagination.prev': 'Prev',
        'pagination.next': 'Next',

        // Common Buttons
        'common.cancel': 'Cancel',
        'common.close': 'Close',

        // Flash Toasts & Footer
        'toast.success': 'Success',
        'toast.error': 'Error',
        'toast.warning': 'Notice',
        'toast.info': 'Info',
        'footer.powered_by': 'Powered by StockSync.',
    },
    fil: {
        ...PUBLIC_LANDING_TRANSLATIONS.fil,
        ...PUBLIC_AUTH_TRANSLATIONS.fil,
        ...STAFF_POS_TRANSLATIONS.fil,
        ...STAFF_OPS_TRANSLATIONS.fil,
        ...STAFF_FREE_TRANSLATIONS.fil,
        ...HEAD_CORE_TRANSLATIONS.fil,
        ...HEAD_INVENTORY_TRANSLATIONS.fil,
        ...HEAD_OPS_TRANSLATIONS.fil,
        ...HEAD_PEOPLE_TRANSLATIONS.fil,
        ...ADMIN_CORE_TRANSLATIONS.fil,
        ...ADMIN_SETTINGS_TRANSLATIONS.fil,
        ...ADMIN_OPS_TRANSLATIONS.fil,
        ...NOTIFICATION_TRANSLATIONS.fil,

        // Navbar & Controls
        'navbar.search_placeholder': 'Maghanap sa workspace...',
        'navbar.search_title': 'Pandaigdigang paghahanap (Ctrl + K)',
        'navbar.language_title': 'Palitan ang wika',
        'navbar.language_heading': 'Wika ng Interface',
        'navbar.theme_title': 'Palitan ang tema',
        'navbar.theme_heading': 'Tema ng Disenyo',
        'navbar.notifications_soon': 'Mga Abiso (Malapit na)',
        'navbar.toggle_menu': 'Buksan o isara ang menu',

        // Landing Navbar
        'landing.nav.home': 'Tahanan',
        'landing.nav.modules': 'Mga Module',
        'landing.nav.workflow': 'Proseso',
        'landing.nav.roles': 'Mga Tungkulín',
        'landing.nav.faq': 'FAQ',
        'landing.nav.dept_portal': 'Portal ng Dept',
        'landing.nav.sign_in': 'Mag-sign In',
        'landing.nav.dashboard': 'Dashboard',

        // Portal & Auth Chrome
        'portal.subtitle_suffix': 'Portal ng Departamento',
        'portal.back_home': 'Bumalik sa Home',
        'portal.home_short': 'Home',
        'auth.badge': 'v2 Operations Portal',
        'auth.rights': 'Nakalaan ang lahat ng karapatan.',

        // Theme labels
        'theme.light': 'Maliwanag',
        'theme.dark': 'Madilim',
        'theme.system': 'Sistema',

        // Sidebar & Roles
        'sidebar.workspace': 'Espasyo ng Trabaho',
        'sidebar.expand': 'Palawakin ang sidebar',
        'sidebar.collapse': 'Paliitin ang sidebar',
        'role.admin': 'Tagapamahala ng Sistema',
        'role.head': 'Puno ng Operasyon',
        'role.staff': 'Kawani',

        // Nav Items
        'nav.admin.dashboard': 'Kalusugan ng Sistema',
        'nav.admin.accounts': 'Mga Pangunahing Account',
        'nav.admin.settings': 'Mga Setting at Taong Panuruan',
        'nav.admin.audit_logs': 'Talaan ng Audit',
        'nav.admin.backups': 'Backup ng Database',
        'nav.admin.recycle_bin': 'Recycle Bin',
        'nav.admin.inspection': 'Inspeksyon ng Suporta',

        'nav.head.dashboard': 'Dashboard ng Head',
        'nav.head.reports': 'Mga Ulat at Analitiks',
        'nav.head.products': 'Master Katalogo',
        'nav.head.categories': 'Mga Kategorya',
        'nav.head.suppliers': 'Mga Supplier',
        'nav.head.ledger': 'Talaan ng Stock Card',
        'nav.head.adjustments': 'Mga Stock Adjustment',
        'nav.head.barcodes': 'Mga Barcode Label',
        'nav.head.pos': 'POS at Remittance',
        'nav.head.departments': 'Mga Departamento',
        'nav.head.requisitions': 'Mga Requisition',
        'nav.head.students': 'Masterlist ng Estudyante',
        'nav.head.free_supplies': 'Libreng Supply Kit',
        'nav.head.staff': 'Mga Kawani at Pahintulot',

        'nav.staff.dashboard': 'Dashboard ng Kawani',
        'nav.staff.shifts': 'Aking Shift at Tala',
        'nav.staff.pos': 'POS Counter',
        'nav.staff.stock_in': 'Stock-In at Low Stock',
        'nav.staff.requisitions': 'Mga Requisition',
        'nav.staff.free_supplies': 'Paglabas ng Libreng Kit',
        'nav.staff.quick_guide': 'Mabilisang Gabay',

        // User Menu & Logout
        'menu.profile': 'Profile',
        'menu.password': 'Palitan ang Password',
        'menu.help': 'Help Center at Gabay',
        'menu.sign_out': 'Mag-sign Out',
        'logout.title': 'Mag-sign Out sa StockSync?',
        'logout.message': 'Mala-log out ka mula sa iyong kasalukuyang sesyon.',
        'logout.confirm': 'Oo, Mag-sign Out',
        'logout.account': 'Account',
        'logout.role': 'Tungkulín',

        // Global Search Palette
        'search.placeholder':
            'Maghanap ng module, produkto, SKU, estudyante, resibo, o requisition...',
        'search.recent': 'Kamakailang Binuksan',
        'search.matching_modules': 'Mga Tugmang Module at Pahina',
        'search.quick_nav': 'Mabilisang Nabigasyon',
        'search.badge_module': 'Module',
        'search.badge_recent': 'Kamakailan',
        'search.empty_title': 'Walang resulta para sa "{query}"',
        'search.empty_desc':
            'Subukang maghanap gamit ang pangalan ng produkto, SKU, barcode, LRN ng estudyante, o reference number.',
        'search.clear': 'Burahin ang Hanap',
        'search.hint_navigate': 'Ilipat',
        'search.hint_open': 'Buksan',
        'search.hint_close': 'Isara',
        'search.min_chars': 'Mag-type ng hindi bababa sa 2 letra para maghanap sa database',
        'search.searching': 'Naghahanap sa workspace...',
        'search.found_count': '{count} resulta ang nahanap',

        // Table & Pagination
        'table.selected': 'napili',
        'table.clear': 'Alisin',
        'pagination.rows': 'Linya:',
        'pagination.showing': 'Ipinapakita',
        'pagination.of': 'sa',
        'pagination.prev': 'Nakaraan',
        'pagination.next': 'Susunod',

        // Common Buttons
        'common.cancel': 'Kanselahin',
        'common.close': 'Isara',

        // Flash Toasts & Footer
        'toast.success': 'Matagumpay',
        'toast.error': 'May Error',
        'toast.warning': 'Paalala',
        'toast.info': 'Impormasyon',
        'footer.powered_by': 'Pinapagana ng StockSync.',
    },
};

export function pluralize(count, singular, plural = `${singular}s`) {
    const numeric = Number(String(count ?? 0).replace(/,/g, ''));
    return Math.abs(numeric) === 1 ? singular : plural;
}

export function translate(locale = 'en', key = '', params = {}) {
    const dict = TRANSLATIONS[locale] || TRANSLATIONS.en;
    let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;

    text = text.replace(/\{\{(\w+)\|([^|{}]+)\|([^{}]+)\}\}/g, (_, paramKey, singular, plural) =>
        pluralize(params[paramKey], singular, plural)
    );

    Object.entries(params).forEach(([k, v]) => {
        text = text.replaceAll(`{${k}}`, String(v ?? ''));
    });

    return text;
}
