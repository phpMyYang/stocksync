export const HELP_CENTER_STAFF_DOCS = {
    en: [
        {
            title: 'Staff Dashboard & Enabled Counter Modules',
            href: '/staff/dashboard',
            summary:
                'View permission-scoped daily KPIs in a clean 3-column grid, jump straight into unlocked counter modules, and review your last 50 paginated counter actions.',
            steps: [
                'Only KPIs and shortcuts for modules enabled by your Operations Head appear on your dashboard.',
                'Click any KPI card or module shortcut to open that counter workspace immediately.',
                'Use the pagination bar in My Recent Activity Log (5/10/25/50 rows) to review your recent counter actions.',
            ],
        },
        {
            title: 'Opening & Closing a POS Shift (Pending-Void Guard)',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Declare your starting cash float before selling, monitor live Opening Float, Expected Drawer, and Completed/Voided counts, and close your shift for Head verification.',
            steps: [
                'Enter your Opening Cash Float and optional shift notes before ringing up sales.',
                'Track live Expected Drawer cash plus Completed and Voided receipt counters in the Active Shift Status Bar.',
                'Shifts cannot be closed while any POS void request is still pending Head review — resolve pending voids first.',
            ],
        },
        {
            title: 'POS Checkout, USB Barcode Scanning & Thermal Receipts',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Scan product barcodes or SKUs even while search or category filters are active, use Exact Cash presets, and print auto-height 80mm or 58mm thermal receipts.',
            steps: [
                'USB barcode/SKU scans always search the full active POS catalog regardless of active search text or category filters.',
                'Filter items visually by Category and product thumbnail, then tap tiles to add them to Current Cart.',
                'Use Exact Cash or bill preset buttons to compute change, then choose 80mm Thermal or 58mm Mini inside the scrollable receipt modal (toasts auto-hide on print).',
            ],
        },
        {
            title: 'POS Void Requests, Override PIN & Verified-Shift Lock',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Void completed receipts immediately using a 6-digit Head Override PIN or queue a real-time approval request for the Operations Head.',
            steps: [
                'Approved voids automatically restore sold quantities to inventory and recalculate shift expected cash.',
                'Submitting a void approval request sends a real-time alert straight to the Operations Head.',
                'Receipts belonging to an already VERIFIED shift are permanently locked and can no longer be voided.',
            ],
        },
        {
            title: 'My Shift History & POS Receipts Log',
            href: '/staff/shifts',
            summary:
                'Search and filter all your historical POS shifts and issued receipts, track remittance verification status, and reprint thermal receipts anytime.',
            steps: [
                'Filter Shift History by shift number, notes, or status (Open, Closed, Verified).',
                'Filter My POS Receipts by receipt number, buyer name, shift number, or status (Completed, Voided).',
                'Click View / Print Receipt on any row to open the scrollable 80mm / 58mm thermal receipt modal.',
            ],
        },
        {
            title: 'Stock-In Receiving, Unit Cost & Adjustments',
            href: '/staff/stock-in',
            perms: ['can_stock_in'],
            summary:
                'Encode supplier deliveries with optional unit cost, monitor low-stock items live, and submit stock adjustments including positive or negative audit variance.',
            steps: [
                'Select Product, Supplier, Quantity (+), optional Unit Cost, and DR/Reference # — only Stock-In deliveries appear in My Recent Stock-In Encodings.',
                'Use the debounced catalog search and Low-Stock Only toggle to spot items at or below minimum stock.',
                'For Audit Variance reports, choose Deduct (-) or Add (+); Head receives a live alert and Head review remarks appear on your history card.',
            ],
        },
        {
            title: 'Department Requisitions: Walk-In & Thermal Issuance Slip',
            href: '/staff/requisitions',
            perms: ['can_encode_dept_requisitions', 'can_release_dept_requisitions'],
            summary:
                'Encode walk-in department requests, track Head approval status, spot stock-shortage badges, verify pickups via Dept PIN or signature, and print thermal Issuance Slips.',
            steps: [
                'Track every walk-in request you encode (Pending, Approved, Rejected, plus Head remarks) under My Encoded Walk-In Requests.',
                'Search or filter queues by department and check for Stock Shortage badges before starting a release.',
                'Verify the recipient via 6-digit Department Access PIN or Digital Signature Pad to deduct stock and print the scrollable 80mm / 58mm Issuance Slip.',
            ],
        },
        {
            title: 'Free Student Supplies, Digital Signature & Claim Slips',
            href: '/staff/free-supplies',
            perms: ['can_release_free_supplies'],
            summary:
                'Search students live by Student Number, LRN, or name, check campaign schedule windows, capture a mandatory recipient signature, and print thermal Claim Slips.',
            steps: [
                'Search by Student Number, LRN (dash/space-insensitive), full name, strand, or section; upcoming or ended campaign banners appear automatically when outside the schedule window.',
                'Confirm the Receiver Name (Student or Parent/Guardian) and capture a digital signature on the Signature Pad before releasing partial or full kits.',
                'Completed claims activate the permanent Double-Claim Lock; print the scrollable 80mm / 58mm Claim Slip or filter past claims by keyword and status (Claimed / Partial).',
            ],
        },
        {
            title: 'Notifications Center & Global Search (Ctrl + K)',
            href: '/notifications',
            summary:
                'Receive real-time permission and approval updates in the Notification Bell and jump quickly across permitted modules or records with Global Search.',
            steps: [
                'Open the top-bar Notification Bell or Notification Center to review unread alerts, toggle read/unread status, or mark all as read.',
                'Live alerts notify you when the Operations Head updates your module permissions or reviews your submitted requests.',
                'Press Ctrl + K (or tap Search Workspace) to search products, receipts, students, or requisitions strictly within your enabled permissions.',
            ],
        },
        {
            title: 'Account Profile, Language/Theme & Password Security',
            href: '/settings/profile',
            summary:
                'Keep your profile photo, contact number, email address, appearance theme, interface language, and sign-in password up to date.',
            steps: [
                'Update your avatar, display name, contact number, or email in Account Profile (changing your email requires 1-hour single-use email re-verification).',
                'Change your password under Change Password using the live Password Strength Indicator (8+ chars, uppercase, lowercase, number, and symbol).',
                'Switch anytime between English / Filipino and Light / Dark / System themes from the top bar — printed receipts and slips automatically stay clean white.',
            ],
        },
    ],
    fil: [
        {
            title: 'Dashboard ng Kawani at mga Bukas na Module',
            href: '/staff/dashboard',
            summary:
                'Tingnan ang iyong mga KPI sa malinis na 3-column grid ayon sa pahintulot, direktang buksan ang mga aktibong module, at suriin ang huling 50 naka-paginate na aktibidad.',
            steps: [
                'Ang mga KPI at shortcut lamang ng mga module na pinahintulutan ng Operations Head ang lalabas sa dashboard.',
                'I-click ang anumang KPI card o module shortcut upang buksan agad ang naturang counter module.',
                'Gamitin ang pagination sa Aking Kamakailang Aktibidad (5/10/25/50 linya) upang balikan ang iyong mga transaksyon.',
            ],
        },
        {
            title: 'Pagbukas at Pagsara ng POS Shift (Pending-Void Guard)',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Ideklara ang panimulang cash float bago magbenta, bantayan ang live na Opening Float, Expected Drawer, at bilang ng Completed/Voided, at isara ang shift para sa Head.',
            steps: [
                'Ilagay ang Panimulang Pera sa Drawer at opsyonal na tala bago magsimula ng pagbebenta.',
                'Tingnan sa Active Shift Status Bar ang live na Inaasahang Pera sa Drawer at bilang ng Completed at Voided na benta.',
                'Hindi maisasara ang shift habang may nakabinbing void request para sa Head — tapusin muna ang review ng void.',
            ],
        },
        {
            title: 'POS Checkout, USB Barcode Scan at Thermal Receipt',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Mag-scan ng barcode o SKU kahit may aktibong search o category filter, gamitin ang Exact Cash preset, at mag-print ng 80mm o 58mm thermal receipt.',
            steps: [
                'Laging naghahanap ang USB barcode/SKU scanner sa buong aktibong POS katalogo kahit may nakasulat sa search o piniling kategorya.',
                'Salain ang mga gamit ayon sa Kategorya at thumbnail, at pindutin ang item upang idagdag sa Current Cart.',
                'Gamitin ang Eksakto o bill preset buttons para sa sukli, at pumili ng 80mm Thermal o 58mm Mini sa scrollable receipt modal (awtomatikong nakatago ang toast sa print).',
            ],
        },
        {
            title: 'Mga POS Void Request, Override PIN at Verified-Shift Lock',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'I-void ang natapos na resibo nang direkta gamit ang 6-digit Head Override PIN o magpadala ng real-time approval request sa Operations Head.',
            steps: [
                'Awtomatikong ibinabalik sa imbentaryo ang mga item at ina-adjust ang inaasahang pera sa shift kapag naaprubahan ang void.',
                'Nagpapadala ng real-time alert sa Head ang bawat isinumiteng POS void approval request.',
                'Permanenteng naka-lock ang mga resibong nasa VERIFIED na shift at hindi na maaaring i-void.',
            ],
        },
        {
            title: 'Kasaysayan ng Shift at mga Resibo sa POS',
            href: '/staff/shifts',
            summary:
                'Maghanap at mag-filter sa iyong nakaraang POS shifts at mga nailabas na resibo, subaybayan ang beripikasyon, at mag-reprint ng thermal receipt anumang oras.',
            steps: [
                'I-filter ang Kasaysayan ng Shift ayon sa shift #, tala, o estado (Bukas, Sarado, Beripikado).',
                'I-filter ang Aking mga Resibo ayon sa resibo #, mamimili, shift #, o estado (Tapos Na, Voided).',
                'Pindutin ang Tingnan / I-print ang Resibo upang mabuksan ang scrollable na 80mm / 58mm thermal receipt modal.',
            ],
        },
        {
            title: 'Pagtanggap ng Stock-In, Unit Cost at Adjustments',
            href: '/staff/stock-in',
            perms: ['can_stock_in'],
            summary:
                'Itala ang supplier deliveries na may opsyonal na unit cost, salain ang low-stock items, at magsumite ng adjustment kasama ang +/- audit variance.',
            steps: [
                'Pumili ng Produkto, Supplier, Dami (+), opsyonal na Unit Cost, at DR/Reference # — mga Stock-In delivery lamang ang lalabas sa iyong history.',
                'Gamitin ang auto-search at Low-Stock Lang filter upang makita agad ang mga gamit na paubos na.',
                'Sa Audit Variance, piliin ang Ibawas (-) o Idagdag (+); nakakatanggap ng live alert ang Head at makikita ang tala ng Head sa iyong card.',
            ],
        },
        {
            title: 'Requisition ng Departamento: Walk-In at Thermal Issuance Slip',
            href: '/staff/requisitions',
            perms: ['can_encode_dept_requisitions', 'can_release_dept_requisitions'],
            summary:
                'Mag-encode ng walk-in request, bantayan ang aprubasyon ng Head, tingnan ang babala sa kulang na stock, beripikahin ang pickup, at mag-print ng thermal Issuance Slip.',
            steps: [
                'Subaybayan ang lahat ng in-encode mong walk-in request at tala ng Head sa Mga In-encode Kong Walk-In Request.',
                'Maghanap o mag-filter ayon sa departamento at bantayan ang badge na Kulang ang Stock bago maglabas.',
                'Beripikahin ang tatanggap gamit ang 6-digit Department PIN o Digital Signature Pad upang mabawas sa stock at mai-print ang scrollable na 80mm / 58mm Issuance Slip.',
            ],
        },
        {
            title: 'Libreng Supply ng Estudyante, Digital na Pirma at Claim Slip',
            href: '/staff/free-supplies',
            perms: ['can_release_free_supplies'],
            summary:
                'Maghanap ng estudyante gamit ang Student Number, LRN, o pangalan, suriin ang iskedyul ng kampanya, kumuha ng pirma, at mag-print ng thermal Claim Slip.',
            steps: [
                'Maghanap gamit ang Student Number, LRN (kahit may gitling o wala), buong pangalan, strand, o seksyon; awtomatikong lalabas ang abiso kung upcoming o tapos na ang kampanya.',
                'Ilagay ang Pangalan ng Tatanggap (Estudyante o Magulang) at kunin ang digital na pirma sa Signature Pad bago maglabas ng bahagya o buong kit.',
                'Naka-lock laban sa dobleng paglabas ang mga kumpletong claim; i-print ang scrollable na 80mm / 58mm Claim Slip o i-filter ang mga claim ayon sa keyword at estado (Nakuha Na / Bahagya).',
            ],
        },
        {
            title: 'Notification Center at Pandaigdigang Paghahanap (Ctrl + K)',
            href: '/notifications',
            summary:
                'Makatanggap ng real-time na abiso sa Notification Bell at mabilis na maghanap sa mga pinahihintulutang module at tala gamit ang Global Search.',
            steps: [
                'Buksan ang Notification Bell o Notification Center upang makita ang mga bagong abiso, palitan ang read/unread status, o markahang nabasa lahat.',
                'Awtomatiko kang inaabisuhan kapag binago ng Operations Head ang iyong mga pahintulot o nasuri ang iyong request.',
                'Pindutin ang Ctrl + K upang maghanap ng produkto, resibo, estudyante, o requisition na saklaw lamang ng aktibo mong pahintulot.',
            ],
        },
        {
            title: 'Account Profile, Wika/Tema at Seguridad ng Password',
            href: '/settings/profile',
            summary:
                'Panatilihing updated ang iyong larawan, contact number, email address, tema, wika ng interface, at password.',
            steps: [
                'I-update ang avatar, pangalan, contact number, o email sa Account Profile (kinakailangan ng muling beripikasyon sa email kapag pinalitan ito).',
                'Palitan ang password sa Change Password gamit ang live Password Strength Indicator (8+ chars, uppercase, lowercase, numero, at simbolo).',
                'Lumipat anumang oras sa English / Filipino at Light / Dark / System theme sa top bar — laging malinis na puting papel ang mga ini-print na resibo at slip.',
            ],
        },
    ],
};
