export const HELP_CENTER_STAFF_DOCS = {
    en: [
        {
            title: 'Staff Dashboard & Enabled Counter Modules',
            href: '/staff/dashboard',
            summary:
                'View permission-scoped daily KPIs, jump straight into unlocked counter modules, and review your last 50 paginated counter actions.',
            steps: [
                'Only KPIs and shortcuts for modules enabled by your Operations Head appear on your dashboard.',
                'Click any KPI card or module shortcut to open that counter workspace immediately.',
                'Use the pagination bar in My Recent Activity Log (5/10/25/50 rows) to review your shift actions.',
            ],
        },
        {
            title: 'Opening & Closing a POS Shift (Pending-Void Guard)',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Declare your starting cash float before selling, monitor live completed/voided counts, and close your shift cleanly for Head remittance verification.',
            steps: [
                'Enter your Opening Cash Float and optional shift notes before ringing up sales.',
                'Watch the Shift Status Bar for real-time Expected Drawer cash plus Completed and Voided receipt counters.',
                'Shifts cannot be closed while any POS void request is still pending Head review — resolve pending voids first.',
            ],
        },
        {
            title: 'POS Checkout, Barcode Scanning & Category Filter',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Scan product barcodes or SKUs even while search/category filters are active, use product thumbnails, and check out fast with Exact Cash presets.',
            steps: [
                'USB barcode/SKU scans always search the full active POS catalog regardless of active search text or category filters.',
                'Filter items visually by Category and product thumbnail, then tap tiles to add them to the cart.',
                'Use the Exact Cash or bill preset buttons in Current Cart to compute change accurately and print the receipt.',
            ],
        },
        {
            title: 'POS Void Requests, Override PIN & Verified-Shift Lock',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Void completed receipts either immediately with a Head Override PIN or by queueing a real-time Head approval request.',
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
                'Search and filter all your historical POS shifts and issued receipts, track remittance verification status, and reprint receipts anytime.',
            steps: [
                'Filter Shift History by shift number, notes, or status (Open, Closed, Verified).',
                'Filter My POS Receipts by receipt number, buyer name, shift number, or status (Completed, Voided).',
                'Click View / Print Receipt on any row to open the printable thermal/A4 receipt modal.',
            ],
        },
        {
            title: 'Stock-In Receiving, Unit Cost & Adjustments',
            href: '/staff/stock-in',
            perms: ['can_stock_in'],
            summary:
                'Encode supplier deliveries with optional unit cost, filter low-stock items live, and submit stock adjustments (including positive/negative audit variance).',
            steps: [
                'Enter Supplier, Quantity (+), optional Unit Cost, and DR/Invoice Reference # — deliveries appear cleanly in My Recent Stock-In Encodings.',
                'Use the debounced search and Low-Stock Only toggle to spot items at or below minimum stock.',
                'For Audit Variance reports, choose Deduct (-) or Add (+); Head receives a live alert and Head review remarks appear right on your card.',
            ],
        },
        {
            title: 'Department Requisitions: Walk-In & Verified Release',
            href: '/staff/requisitions',
            perms: ['can_encode_dept_requisitions', 'can_release_dept_requisitions'],
            summary:
                'Encode walk-in department requests, monitor Head approval status, watch for stock-shortage badges, and verify pickups via Dept PIN or digital signature.',
            steps: [
                'Track every walk-in request you encode (Pending, Approved, Rejected, plus Head remarks) under My Encoded Walk-In Requests.',
                'Search or filter queues by department and watch for Stock Shortage badges before starting a release.',
                'Verify the recipient via 6-digit Department Access PIN or Digital Signature Pad to deduct stock and print the Issuance Slip.',
            ],
        },
        {
            title: 'Free Student Supplies & Schedule Windows',
            href: '/staff/free-supplies',
            perms: ['can_release_free_supplies'],
            summary:
                'Search by Student Number, LRN, or name to check eligible campaigns, view upcoming/ended schedule notices, release partial or full kits, and filter past claims.',
            steps: [
                'Search by Student Number, LRN, or student name; an empty-state notice confirms when no active student matches your query.',
                'Blue/amber banners notify you if a campaign for the student grade is Upcoming or Ended outside its schedule window.',
                'Partial releases track remaining balances automatically, completed kits activate the Double-Claim Lock, and My Recent Releases supports search/status filters.',
            ],
        },
    ],
    fil: [
        {
            title: 'Dashboard ng Kawani at mga Bukas na Module',
            href: '/staff/dashboard',
            summary:
                'Tingnan ang iyong mga KPI ayon sa pahintulot, direktang buksan ang mga aktibong module, at suriin ang huling 50 naka-paginate na aktibidad.',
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
                'Ideklara ang panimulang cash float bago magbenta, bantayan ang bilang ng tapos at voided na resibo, at isara ang shift para sa remittance.',
            steps: [
                'Ilagay ang Panimulang Pera sa Drawer at opsyonal na tala bago magsimula ng pagbebenta.',
                'Tingnan sa Shift Status Bar ang live na Inaasahang Pera sa Drawer at bilang ng Completed at Voided na benta.',
                'Hindi maisasara ang shift habang may nakabinbing void request para sa Head — tapusin muna ang review ng void.',
            ],
        },
        {
            title: 'POS Checkout, Barcode Scan at Filter ng Kategorya',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'Mag-scan ng barcode o SKU kahit may aktibong search/category filter, tingnan ang product thumbnails, at gamitin ang Exact Cash preset.',
            steps: [
                'Laging naghahanap ang barcode/SKU scanner sa buong aktibong POS katalogo kahit may nakasulat sa search o piniling kategorya.',
                'Salain ang mga gamit ayon sa Kategorya at thumbnail, at pindutin ang item upang idagdag sa cart.',
                'Gamitin ang Eksakto o bill preset buttons sa Current Cart para sa mabilis na sukli at pag-print ng resibo.',
            ],
        },
        {
            title: 'Mga POS Void Request, Override PIN at Verified-Shift Lock',
            href: '/staff/pos',
            perms: ['can_access_pos'],
            summary:
                'I-void ang natapos na resibo nang direkta gamit ang Head Override PIN o magpadala ng real-time approval request sa Operations Head.',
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
                'Maghanap at mag-filter sa iyong nakaraang POS shifts at mga nailabas na resibo, subaybayan ang beripikasyon, at mag-reprint anumang oras.',
            steps: [
                'I-filter ang Kasaysayan ng Shift ayon sa shift #, tala, o estado (Bukas, Sarado, Beripikado).',
                'I-filter ang Aking mga Resibo ayon sa resibo #, mamimili, shift #, o estado (Tapos Na, Voided).',
                'Pindutin ang Tingnan / I-print ang Resibo upang muling mabuksan o mai-print ang kopya.',
            ],
        },
        {
            title: 'Pagtanggap ng Stock-In, Unit Cost at Adjustments',
            href: '/staff/stock-in',
            perms: ['can_stock_in'],
            summary:
                'Itala ang supplier deliveries na may opsyonal na unit cost, salain ang low-stock items, at magsumite ng adjustment (kasama ang +/- audit variance).',
            steps: [
                'Ilagay ang Supplier, Dami (+), opsyonal na Unit Cost, at DR/Reference # — mga Stock-In delivery lamang ang lalabas sa iyong history.',
                'Gamitin ang auto-search at Low-Stock Lang filter upang makita agad ang mga gamit na paubos na.',
                'Sa Audit Variance, piliin ang Ibawas (-) o Idagdag (+); nakakatanggap ng live alert ang Head at makikita ang tala ng Head sa iyong card.',
            ],
        },
        {
            title: 'Requisition ng Departamento: Walk-In at Beripikadong Paglabas',
            href: '/staff/requisitions',
            perms: ['can_encode_dept_requisitions', 'can_release_dept_requisitions'],
            summary:
                'Mag-encode ng walk-in request, bantayan ang aprubasyon ng Head, tingnan ang babala sa kulang na stock, at maglabas gamit ang Dept PIN o pirma.',
            steps: [
                'Subaybayan ang lahat ng in-encode mong walk-in request at tala ng Head sa Mga In-encode Kong Walk-In Request.',
                'Maghanap o mag-filter ayon sa departamento at bantayan ang badge na Kulang ang Stock bago maglabas.',
                'Beripikahin ang tatanggap gamit ang 6-digit Department PIN o Digital Signature Pad upang mabawas sa stock at mai-print ang Issuance Slip.',
            ],
        },
        {
            title: 'Libreng Supply ng Estudyante at Iskedyul ng Kampanya',
            href: '/staff/free-supplies',
            perms: ['can_release_free_supplies'],
            summary:
                'Maghanap gamit ang Student Number, LRN, o pangalan upang makita ang kwalipikadong kampanya, abiso ng iskedyul, bahagya o buong paglabas, at filter ng mga claim.',
            steps: [
                'Maghanap gamit ang Student Number, LRN, o pangalan; may malinaw na abiso kung walang aktibong estudyanteng tumugma.',
                'Nagpapakita ng banner kung ang kampanya para sa baitang ng estudyante ay magbubukas pa lang o tapos na.',
                'Binabantayan ng partial release ang natitirang balanse, naka-lock ang kumpletong claim, at may search/status filter ang listahan ng claims.',
            ],
        },
    ],
};
