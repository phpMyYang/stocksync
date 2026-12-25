export const PUBLIC_LANDING_TRANSLATIONS = {
    en: {
        // Legal & Error Pages
        'legal.terms': 'Terms & Conditions',
        'legal.privacy': 'Privacy Policy',
        'legal.cookies': 'Cookies Policy',
        'error.401': 'Authentication Required',
        'error.403': 'Access Forbidden',
        'error.404': 'Page Not Found',
        'error.405': 'Method Not Allowed',
        'error.413': 'Payload Too Large',
        'error.419': 'Session Expired',
        'error.429': 'Too Many Requests',
        'error.500': 'Server Error',
        'error.503': 'Service Unavailable',
        'error.unexpected': 'Unexpected Error',
        'error.default_msg': 'Please try again or return to the dashboard.',
        'error.go_back': 'Go Back',
        'error.back_home': 'Back to Home',
        'error.badge_404': 'Route Not Found',
        'error.badge_503': 'Maintenance Mode Active',
        'error.badge_500': 'Module / System Interruption',
        'error.badge_403': 'Restricted Area',
        'error.badge_429': 'Rate Limit Protection',
        'error.badge_default': 'System Notice',
        'error.title_503': 'System Under Maintenance',
        'error.subtitle_404':
            'The page, report, or inventory record you tried to open may have moved, been archived, or does not exist.',
        'error.subtitle_503':
            'We are currently performing scheduled maintenance to keep your inventory, POS, and requisition records accurate and secure.',
        'error.subtitle_500':
            'Something went wrong while opening this page or module. Your saved records are safe — try reloading or returning to your workspace.',
        'error.subtitle_403':
            'Your current account role or module permission matrix does not grant access to this section.',
        'error.subtitle_429':
            'Too many requests were received in a short time. Please pause briefly and try again.',
        'error.requested_path': 'Requested Address',
        'error.admin_notice': 'Administrator Notice',
        'error.safe_data_title': 'Your Records Are Safe',
        'error.safe_data_desc':
            'All saved inventory, POS sales, and requisitions remain protected.',
        'error.auto_resume_title': 'Automatic Resumption',
        'error.auto_resume_desc': 'Refresh this page once the maintenance window concludes.',
        'error.check_status': 'Check Status',
        'error.checking_status': 'Checking...',
        'error.admin_sign_in': 'Administrator Sign In',
        'error.open_workspace': 'My Workspace',
        'error.dept_portal': 'Department Portal',
        'error.quick_links': 'Where would you like to go?',
        'error.try_again': 'Reload Page',
        'error.retry_module': 'Retry Module',
        'error.reference_code': 'Reference Code',
        'error.copy_code': 'Copy',
        'error.copied_code': 'Copied',
        'error.need_help': 'Need urgent assistance?',
        'error.module_crash_badge': 'Module Render Error',
        'error.module_crash_title': 'Unable to display this module',
        'error.module_crash_desc':
            'An unexpected error occurred while rendering this page. Your saved data is unaffected — retry the module or select another section from the sidebar.',
        'error.app_crash_title': 'Something went wrong',
        'error.realtime_maint_on_title': 'Maintenance Mode Activated',
        'error.realtime_maint_on_desc': 'Switching to the maintenance screen...',
        'error.realtime_maint_off_title': 'System is Back Online',
        'error.realtime_maint_off_desc': 'Maintenance is complete. Returning to StockSync...',
        'error.app_crash_desc':
            'An unexpected interface error interrupted this view. Your saved records are safe — reload the page or return to home.',

        // Landing Hero & CTA
        'landing.head_title': 'School Inventory, POS & Supply Releasing',
        'landing.badge_fallback': 'School Operations Suite',
        'landing.hero_title_prefix': 'School Inventory, POS & Supply Releasing —',
        'landing.hero_title_highlight': 'All in Sync.',
        'landing.hero_desc_prefix':
            'Manage paid school supplies checkout, PIN-protected department requisitions, and free student kit distributions for',
        'landing.hero_desc_suffix':
            'with real-time stock accuracy and complete audit accountability.',
        'landing.open_workspace': 'Open My Workspace',
        'landing.sign_in_workspace': 'Sign In to Workspace',
        'landing.dept_portal_btn': 'Department Supply Portal',
        'landing.track_placeholder': 'Track Dept Request (e.g., REQ-20261219-XXXXXX)',
        'landing.track_status': 'Track Status',
        'landing.cta_title': 'Ready to access {school} operations?',
        'landing.cta_desc':
            'Authorized Admin, Operations Head, and Counter Staff can sign in directly, while departments can request or track office supplies using their assigned 6-digit PIN.',
        'landing.go_dashboard': 'Go to Dashboard',
        'landing.request_supplies': 'Request Supplies',

        // Landing Hero Preview
        'landing.preview.live_ws': 'Live WebSockets',
        'landing.preview.c1_title': 'School Supplies POS',
        'landing.preview.c1_meta': 'Barcode scan · Shift cash drawer · PIN voiding',
        'landing.preview.c1_badge': 'Counter Ready',
        'landing.preview.c2_title': 'Department Requisitions',
        'landing.preview.c2_meta': '6-Digit PIN portal · Partial approval · PIN o pirma sa pickup',
        'landing.preview.c2_badge': 'Zero Account',
        'landing.preview.c3_title': 'Free Student Supply Kits',
        'landing.preview.c3_meta':
            'Queued CSV masterlist · Digital signature · Grade/section tracker',
        'landing.preview.c3_badge': 'Double-Claim Lock',
        'landing.preview.c4_title': 'Digital Stock Card Ledger',
        'landing.preview.c4_meta': 'Atomic balances · Code128B labels · Low-stock alerts',
        'landing.preview.c4_badge': 'Real-Time Sync',
        'landing.preview.security': 'Argon2id · Strict RBAC · Immutable Audit Trail',
        'landing.preview.version': 'v2.2 Ready',

        // Landing Feature Sections
        'landing.modules.eyebrow': 'Core Modules',
        'landing.modules.title': 'Built for real campus supply operations',
        'landing.modules.subtitle':
            'One unified platform covering paid school supplies, internal office requisitions, and free student kit distributions.',
        'landing.modules.m1_title': 'School Supplies POS & Remittance',
        'landing.modules.m1_desc':
            'Fast barcode/SKU checkout, shift opening float & expected drawer tracking, printable receipts, and rate-limited Head Override PIN voiding.',
        'landing.modules.m2_title': 'Master Catalog & Digital Stock Card',
        'landing.modules.m2_desc':
            'Every stock-in, sale, adjustment, and release writes atomically to a concurrency-safe ledger with printable Code128B barcode sheets.',
        'landing.modules.m3_title': 'PIN-Protected Department Portal',
        'landing.modules.m3_desc':
            'Offices submit supply requests using a 6-digit Department PIN—no user accounts needed—with live Reference # tracking and PIN or signature-verified pickup.',
        'landing.modules.m4_title': 'Free Student Kits & Double-Claim Lock',
        'landing.modules.m4_desc':
            'Import students (Student Number, LRN & strand) via queued CSV with duplicate detection, capture digital claim signatures, and enforce Double-Claim Locks within scheduled campaign windows.',
        'landing.modules.m5_title': 'Executive Dashboards & Live Monitor',
        'landing.modules.m5_desc':
            'Real-time Reverb notifications, persistent alert bell, operational activity logs, and live monitoring for low stock, pending approvals, and closed shifts.',
        'landing.modules.m6_title': 'School-Branded Reports & CSV Exports',
        'landing.modules.m6_desc':
            'Generate printable A4 reports and instant CSV downloads for POS sales, inventory valuation, stock ledger, requisitions, and free supply campaigns.',

        'landing.workflow.eyebrow': 'How It Works',
        'landing.workflow.title': 'From delivery receipt to verified release',
        'landing.workflow.step': 'STEP',
        'landing.workflow.s1_title': 'Receive & Classify Stock',
        'landing.workflow.s1_detail':
            'Tag items cleanly into School Supplies for Sale, Office Supplies, or Free Student Kits with structured SKU tagging and auto-generated Code128B barcodes.',
        'landing.workflow.s2_title': 'Sell, Approve & Release',
        'landing.workflow.s2_detail':
            'Process counter sales on POS, review PIN-submitted department requests, and release student kits with real-time stock deductions.',
        'landing.workflow.s3_title': 'Reconcile & Audit Live',
        'landing.workflow.s3_detail':
            'Verify end-of-shift cash declarations, monitor staff operations in real time, and back up the database with SHA-256 integrity checks.',

        'landing.roles.eyebrow': 'Strict Role Separation',
        'landing.roles.title': 'Clear boundaries for every user',
        'landing.roles.r1': 'System Admin',
        'landing.roles.r1_p1': 'System health, school year rollover & branding',
        'landing.roles.r1_p2': 'SHA-256 verified backups, SQL upload & guarded restore',
        'landing.roles.r1_p3': 'Audit trail archiving, Recycle Bin, failed jobs & maintenance mode',
        'landing.roles.r2': 'Operations Head',
        'landing.roles.r2_p1': 'Master catalog, stock adjustments & POS shift verification',
        'landing.roles.r2_p2':
            'Department PINs, requisitions, student masterlist & free kit campaigns',
        'landing.roles.r2_p3': 'Live Staff Permission Matrix, activity logs, analytics & reports',
        'landing.roles.r3': 'Counter Staff',
        'landing.roles.r3_p1': 'Dynamic workspace controlled live by Head permissions',
        'landing.roles.r3_p2': 'POS counter, stock-in receiving & shift transaction logs',
        'landing.roles.r3_p3': 'Walk-in/verified dept releasing & signed student kit claims',
        'landing.roles.r4': 'Department Reps',
        'landing.roles.r4_p1': 'Zero account setup — access via 6-digit Department PIN',
        'landing.roles.r4_p2': 'Browse active office supplies with clear availability tags',
        'landing.roles.r4_p3': 'Track approval & pickup readiness using Reference #',

        // Landing FAQ
        'landing.faq.eyebrow': 'Frequently Asked Questions',
        'landing.faq.title': 'Quick answers for campus users',
        'landing.faq.subtitle':
            'Everything departments, staff, and administrators need to know about using StockSync.',
        'landing.faq.q1':
            'Do department representatives need a StockSync user account to request office supplies?',
        'landing.faq.a1':
            'No. Department representatives only need their assigned 6-digit Department Access PIN from the Operations Head. Simply open the Department Supply Portal, choose your office, enter the PIN, and submit your request.',
        'landing.faq.q2':
            'How do I check if my department supply request is already approved or ready for pickup?',
        'landing.faq.a2':
            'Enter your Reference Number (e.g., REQ-20261219-XXXXXX) in the Track Dept Request bar on the Home section or inside the Department Portal’s Track Request Status tab to see live review remarks and approved quantities.',
        'landing.faq.q3':
            'What happens if a Department PIN is entered incorrectly multiple times or expires?',
        'landing.faq.a3':
            'For security, repeated invalid PIN attempts trigger a temporary lockout configured by the System Admin. Contact the Operations Head to unlock the department PIN or rotate a fresh 6-digit PIN.',
        'landing.faq.q4':
            'How does StockSync prevent duplicate claims during Free Student Supplies distribution?',
        'landing.faq.a4':
            'Every campaign enforces a database-backed Double-Claim Lock per student within its active schedule window. Staff can release full or partial kits with required student or guardian digital signature capture, and once entitled items are completely issued, further release attempts are automatically blocked.',
        'landing.faq.q5':
            'Can Counter Staff void a POS receipt or edit product prices on their own?',
        'landing.faq.a5':
            'No. Product pricing and catalog controls are strictly limited to the Operations Head. Voiding a completed POS sale requires either a live 6-digit Head Override PIN at the counter or submitting a Void Request for Head approval.',
        'landing.faq.q6':
            'How are student records, digital signatures, and transaction logs protected?',
        'landing.faq.a6':
            'StockSync follows RA 10173 (Philippine Data Privacy Act) principles with Argon2id/bcrypt credential hashing, strict role-based access control, private authenticated storage for digital signatures and avatars, CSV formula-injection sanitization, immutable audit trails, and SHA-256 verified database backups.',

        // Landing Footer
        'landing.footer.powered': 'Powered by StockSync v2',
        'landing.footer.fallback_desc':
            'Unified school inventory control, counter POS, department requisitions, and student free-kit releasing.',
        'landing.footer.quick_links': 'Quick Links',
        'landing.footer.link_home': 'Home',
        'landing.footer.link_modules': 'Core Modules',
        'landing.footer.link_workflow': 'How It Works',
        'landing.footer.link_roles': 'User Roles',
        'landing.footer.link_faq': 'Frequently Asked Questions',
        'landing.footer.link_portal': 'Department Supply Portal →',
        'landing.footer.contact_us': 'Contact Us',
        'landing.footer.mobile': '(Mobile)',
        'landing.footer.tel': '(Tel)',
        'landing.footer.follow_us': 'Follow Us',
        'landing.footer.open_dashboard': 'Open Dashboard →',
        'landing.footer.staff_login': 'Staff / Admin Login →',
        'landing.footer.contact_fallback':
            'Coordinate directly with your Campus Supply & Logistics Office for official contact details.',
        'landing.footer.access_heading': 'Workspace Access',
    },
    fil: {
        // Legal & Error Pages
        'legal.terms': 'Mga Tuntunin at Kundisyon',
        'legal.privacy': 'Patakaran sa Privacy',
        'legal.cookies': 'Patakaran sa Cookies',
        'error.401': 'Kailangan Mag-sign In',
        'error.403': 'Walang Pahintulot',
        'error.404': 'Hindi Nahanap ang Pahina',
        'error.405': 'Hindi Pinapayagang Aksyon',
        'error.413': 'Masyadong Malaki ang File',
        'error.419': 'Nag-expire ang Sesyon',
        'error.429': 'Masyadong Maraming Request',
        'error.500': 'Error sa Server',
        'error.503': 'Hindi Magamit ang Serbisyo',
        'error.unexpected': 'Hindi Inaasahang Error',
        'error.default_msg': 'Subukang muli o bumalik sa dashboard.',
        'error.go_back': 'Bumalik',
        'error.back_home': 'Bumalik sa Home',
        'error.badge_404': 'Hindi Nahanap ang Link',
        'error.badge_503': 'Naka-ON ang Maintenance Mode',
        'error.badge_500': 'Abala sa Module / System',
        'error.badge_403': 'Limitadong Access',
        'error.badge_429': 'Proteksyon sa Rate Limit',
        'error.badge_default': 'Abiso ng System',
        'error.title_503': 'Nasa Maintenance Mode ang System',
        'error.subtitle_404':
            'Maaaring nalipat, na-archive, o hindi umiiral ang pahina, report, o inventory record na sinusubukan mong buksan.',
        'error.subtitle_503':
            'Kasalukuyan kaming nagsasagawa ng nakaiskedyul na maintenance upang mapanatiling maayos at ligtas ang mga record ng inventory, POS, at requisition.',
        'error.subtitle_500':
            'May nangyaring problema habang binubuksan ang module o pahinang ito. Ligtas ang iyong mga naka-save na record — subukang i-reload o bumalik sa workspace.',
        'error.subtitle_403':
            'Walang pahintulot ang kasalukuyang role o module permission ng iyong account para buksan ang seksyong ito.',
        'error.subtitle_429':
            'Masyadong maraming request ang natanggap sa maikling oras. Maghintay muna ng ilang segundo at subukan muli.',
        'error.requested_path': 'Binuksang Address',
        'error.admin_notice': 'Abiso mula sa Administrator',
        'error.safe_data_title': 'Ligtas ang Mga Record',
        'error.safe_data_desc':
            'Nananatiling protektado ang lahat ng inventory, benta sa POS, at requisition.',
        'error.auto_resume_title': 'Awtomatikong Pagbalik',
        'error.auto_resume_desc':
            'I-refresh lang ang pahinang ito kapag natapos na ang maintenance.',
        'error.check_status': 'I-check ang Status',
        'error.checking_status': 'Sinusuri...',
        'error.admin_sign_in': 'Sign In ng Administrator',
        'error.open_workspace': 'Aking Workspace',
        'error.dept_portal': 'Portal ng Departamento',
        'error.quick_links': 'Saan mo gustong pumunta?',
        'error.try_again': 'I-reload ang Pahina',
        'error.retry_module': 'Subukan Muli ang Module',
        'error.reference_code': 'Reference Code',
        'error.copy_code': 'Kopyahin',
        'error.copied_code': 'Nakopya',
        'error.need_help': 'Kailangan ng agarang tulong?',
        'error.module_crash_badge': 'Error sa Pag-load ng Module',
        'error.module_crash_title': 'Hindi maipakita ang module na ito',
        'error.module_crash_desc':
            'May hindi inaasahang error habang nire-render ang pahinang ito. Ligtas ang iyong data — subukan muli ang module o pumili ng ibang menu sa sidebar.',
        'error.realtime_maint_on_title': 'Naka-ON na ang Maintenance Mode',
        'error.realtime_maint_on_desc': 'Lilipat na sa maintenance screen...',
        'error.realtime_maint_off_title': 'Online na Muli ang System',
        'error.realtime_maint_off_desc': 'Tapos na ang maintenance. Babalik na sa StockSync...',
        'error.app_crash_title': 'May nangyaring problema',
        'error.realtime_maint_on_title': 'Maintenance Mode Activated',
        'error.realtime_maint_on_desc': 'Switching to the maintenance screen...',
        'error.realtime_maint_off_title': 'System is Back Online',
        'error.realtime_maint_off_desc': 'Maintenance is complete. Returning to StockSync...',
        'error.app_crash_desc':
            'Nagkaroon ng hindi inaasahang interface error. Ligtas ang iyong mga naka-save na record — i-reload ang pahina o bumalik sa home.',

        // Landing Hero & CTA
        'landing.head_title': 'Imbentaryo ng Paaralan, POS at Paglabas ng Supply',
        'landing.badge_fallback': 'Sistema ng Operasyon ng Paaralan',
        'landing.hero_title_prefix': 'Imbentaryo ng Paaralan, POS at Paglabas ng Supply —',
        'landing.hero_title_highlight': 'Lahat Naka-Sync.',
        'landing.hero_desc_prefix':
            'Pamahalaan ang POS ng school supplies, mga PIN-protected department requisition, at pamamahagi ng libreng student kit para sa',
        'landing.hero_desc_suffix': 'na may real-time na stock accuracy at kumpletong audit trail.',
        'landing.open_workspace': 'Buksan ang Aking Workspace',
        'landing.sign_in_workspace': 'Mag-sign In sa Workspace',
        'landing.dept_portal_btn': 'Portal ng Departamento',
        'landing.track_placeholder': 'I-track ang Request (hal. REQ-20261219-XXXXXX)',
        'landing.track_status': 'Tingnan ang Status',
        'landing.cta_title': 'Handa ka na bang gamitin ang operasyon ng {school}?',
        'landing.cta_desc':
            'Maaaring mag-sign in nang direkta ang Admin, Operations Head, at Counter Staff, habang ang mga departamento ay makakapag-request o makakapag-track gamit ang kanilang 6-digit PIN.',
        'landing.go_dashboard': 'Pumunta sa Dashboard',
        'landing.request_supplies': 'Mag-request ng Supply',

        // Landing Hero Preview
        'landing.preview.live_ws': 'Live WebSockets',
        'landing.preview.c1_title': 'School Supplies POS',
        'landing.preview.c1_meta': 'Barcode scan · Shift cash drawer · PIN voiding',
        'landing.preview.c1_badge': 'Handa sa Counter',
        'landing.preview.c2_title': 'Mga Requisition ng Departamento',
        'landing.preview.c2_meta': '6-Digit PIN portal · Partial approval · Signature pad',
        'landing.preview.c2_badge': 'Walang Account',
        'landing.preview.c3_title': 'Libreng Supply Kit ng Estudyante',
        'landing.preview.c3_meta':
            'Queued CSV masterlist · Digital signature · Tracker bawat baitang/seksyon',
        'landing.preview.c3_badge': 'Double-Claim Lock',
        'landing.preview.c4_title': 'Digital Stock Card Ledger',
        'landing.preview.c4_meta': 'Tumpak na balanse · Code128B label · Low-stock alert',
        'landing.preview.c4_badge': 'Real-Time Sync',
        'landing.preview.security': 'Argon2id · Mahigpit na RBAC · Immutable Audit Trail',
        'landing.preview.version': 'Handa sa v2.2',

        // Landing Feature Sections
        'landing.modules.eyebrow': 'Mga Pangunahing Module',
        'landing.modules.title': 'Dinisenyo para sa totoong operasyon ng paaralan',
        'landing.modules.subtitle':
            'Isang pinagsamang platform para sa bayad na school supplies, office requisitions, at libreng student supply kits.',
        'landing.modules.m1_title': 'School Supplies POS at Remittance',
        'landing.modules.m1_desc':
            'Mabilis na barcode/SKU checkout, pagsubaybay sa shift float at expected cash drawer, napi-print na resibo, at PIN-protected na voiding.',
        'landing.modules.m2_title': 'Master Katalogo at Digital Stock Card',
        'landing.modules.m2_desc':
            'Bawat stock-in, benta, adjustment, at paglabas ng gamit ay naitatala sa concurrency-safe ledger na may napi-print na Code128B barcode.',
        'landing.modules.m3_title': 'PIN-Protected na Portal ng Departamento',
        'landing.modules.m3_desc':
            'Makakapag-request ang mga opisina gamit lang ang 6-digit Department PIN—hindi kailangan ng account—may live Reference # tracker at beripikasyon gamit ang PIN o pirma sa pickup.',
        'landing.modules.m4_title': 'Libreng Student Kits at Double-Claim Lock',
        'landing.modules.m4_desc':
            'Mag-import ng estudyante (Student Number, LRN at strand) gamit ang queued CSV na may duplicate check, kumuha ng digital signature sa pag-claim, at ipatupad ang Double-Claim Lock sa iskedyul ng kampanya.',
        'landing.modules.m5_title': 'Executive Dashboard at Live Monitor',
        'landing.modules.m5_desc':
            'Real-time na Reverb notifications, persistent notification bell, operational activity logs, at live monitoring para sa low stock, nakabinbing aprubasyon, at saradong shift.',
        'landing.modules.m6_title': 'Mga Ulat ng Paaralan at CSV Export',
        'landing.modules.m6_desc':
            'Gumawa ng napi-print na A4 report at instant CSV download para sa POS sales, halaga ng imbentaryo, stock ledger, requisitions, at libreng kits.',

        'landing.workflow.eyebrow': 'Paano Ito Gumagana',
        'landing.workflow.title': 'Mula sa pagtanggap ng delivery hanggang beripikadong paglabas',
        'landing.workflow.step': 'HAKBANG',
        'landing.workflow.s1_title': 'Tanggapin at Uriin ang Stock',
        'landing.workflow.s1_detail':
            'I-tag nang malinaw ang mga produkto bilang School Supplies for Sale, Office Supplies, o Free Student Kits na may maayos na SKU at auto-generated na Code128B barcode.',
        'landing.workflow.s2_title': 'Magbenta, Mag-apruba at Maglabas',
        'landing.workflow.s2_detail':
            'Magproseso ng benta sa POS, suriin ang mga PIN-submitted request ng departamento, at maglabas ng student kits na may real-time stock deduction.',
        'landing.workflow.s3_title': 'Mag-reconcile at Mag-audit nang Live',
        'landing.workflow.s3_detail':
            'Beripikahin ang deklarasyon ng pera pagkatapos ng shift, bantayan ang operasyon nang live, at mag-backup ng database na may SHA-256 verification.',

        'landing.roles.eyebrow': 'Malinaw na Paghihiwalay ng Tungkulín',
        'landing.roles.title': 'Malinaw na hangganan para sa bawat user',
        'landing.roles.r1': 'System Admin',
        'landing.roles.r1_p1': 'Kalusugan ng sistema, school year rollover at branding',
        'landing.roles.r1_p2': 'SHA-256 verified backups, SQL upload at kumpirmadong restore',
        'landing.roles.r1_p3':
            'Pag-archive ng audit trail, Recycle Bin, failed jobs at maintenance mode',
        'landing.roles.r2': 'Operations Head',
        'landing.roles.r2_p1': 'Master katalogo, stock adjustments at beripikasyon ng POS shift',
        'landing.roles.r2_p2':
            'Department PIN, requisition, student masterlist at free kit campaigns',
        'landing.roles.r2_p3': 'Live Staff Permission Matrix, activity logs, analitiks at mga ulat',
        'landing.roles.r3': 'Counter Staff',
        'landing.roles.r3_p1': 'Dynamic workspace na kontrolado nang live ng Operations Head',
        'landing.roles.r3_p2': 'POS counter, pagtanggap ng stock-in at mga shift log',
        'landing.roles.r3_p3':
            'Walk-in/beripikadong release sa dept at pirmadong student kit claim',
        'landing.roles.r4': 'Kinatawan ng Departamento',
        'landing.roles.r4_p1': 'Walang setup ng account — gamit lang ang 6-digit Department PIN',
        'landing.roles.r4_p2': 'Tingnan ang mga aktibong office supplies na may availability tag',
        'landing.roles.r4_p3': 'Subaybayan ang aprubasyon at pickup gamit ang Reference #',

        // Landing FAQ
        'landing.faq.eyebrow': 'Mga Madalas Itanong',
        'landing.faq.title': 'Mabilisang sagot para sa mga gagamit sa campus',
        'landing.faq.subtitle':
            'Lahat ng kailangang malaman ng mga departamento, staff, at administrator sa paggamit ng StockSync.',
        'landing.faq.q1':
            'Kailangan ba ng StockSync account ng kinatawan ng departamento para mag-request ng office supplies?',
        'landing.faq.a1':
            'Hindi. Kailangan lang ng kanilang nakatalagang 6-digit Department Access PIN mula sa Operations Head. Buksan ang Portal ng Departamento, piliin ang opisina, ilagay ang PIN, at isumite ang request.',
        'landing.faq.q2':
            'Paano ko malalaman kung aprubado o handa nang kunin ang aming department supply request?',
        'landing.faq.a2':
            'Ilagay ang iyong Reference Number (hal. REQ-20261219-XXXXXX) sa Track bar sa Home o sa Track Request Status tab ng Portal ng Departamento upang makita ang live status at aprubadong dami.',
        'landing.faq.q3':
            'Ano ang mangyayari kung maraming beses na maling PIN ang nailagay o nag-expire ang PIN?',
        'landing.faq.a3':
            'Para sa seguridad, magkakaroon ng pansamantalang lockout kapag sunod-sunod ang maling PIN. Makipag-ugnayan sa Operations Head para ma-unlock o mapalitan ng bagong 6-digit PIN.',
        'landing.faq.q4':
            'Paano pinipigilan ng StockSync ang dobleng pag-claim sa pamamahagi ng Libreng Supply Kit?',
        'landing.faq.a4':
            'Bawat kampanya ay may Double-Claim Lock sa database bawat estudyante sa loob ng itinakdang iskedyul. Maaaring maglabas ng partial o kumpletong kit ang staff nang may required na digital signature ng estudyante o guardian, at awtomatikong hinaharangan ang dobleng pagkuha.',
        'landing.faq.q5':
            'Maaari bang mag-void ng POS receipt o magbago ng presyo ang Counter Staff nang mag-isa?',
        'landing.faq.a5':
            'Hindi. Ang presyo at katalogo ay para lamang sa Operations Head. Ang pag-void ng tapos nang benta sa POS ay nangangailangan ng 6-digit Head Override PIN o Void Request na aaprubahan ng Head.',
        'landing.faq.q6':
            'Paano pinoprotektahan ang talaan ng mga estudyante, digital signatures, at transaction logs?',
        'landing.faq.a6':
            'Sumusunod ang StockSync sa RA 10173 (Data Privacy Act) na may Argon2id/bcrypt password hashing, mahigpit na role-based access, pribadong authenticated storage para sa digital signatures at avatars, CSV formula-injection sanitization, immutable audit trail, at SHA-256 verified database backups.',

        // Landing Footer
        'landing.footer.powered': 'Pinapagana ng StockSync v2',
        'landing.footer.fallback_desc':
            'Pinagsamang imbentaryo ng paaralan, counter POS, department requisitions, at paglabas ng libreng student kit.',
        'landing.footer.quick_links': 'Mabilisang Link',
        'landing.footer.link_home': 'Tahanan',
        'landing.footer.link_modules': 'Mga Pangunahing Module',
        'landing.footer.link_workflow': 'Paano Ito Gumagana',
        'landing.footer.link_roles': 'Mga Tungkulín',
        'landing.footer.link_faq': 'Mga Madalas Itanong',
        'landing.footer.link_portal': 'Portal ng Departamento →',
        'landing.footer.contact_us': 'Makipag-ugnayan',
        'landing.footer.mobile': '(Mobile)',
        'landing.footer.tel': '(Tel)',
        'landing.footer.follow_us': 'Sundan Kami',
        'landing.footer.open_dashboard': 'Buksan ang Dashboard →',
        'landing.footer.staff_login': 'Login ng Staff / Admin →',
        'landing.footer.contact_fallback':
            'Makipag-ugnayan nang direkta sa inyong Campus Supply & Logistics Office para sa opisyal na detalye.',
        'landing.footer.access_heading': 'Access sa Workspace',
    },
};
