export const HELP_CENTER_EN = {
    admin: [
        {
            title: 'System Health, Utilities & Maintenance Mode',
            href: '/admin/dashboard',
            summary:
                'Monitor MariaDB health, disk usage, runtime stack, active sessions, and queue jobs. Manage failed jobs and toggle Maintenance Mode while retaining Admin bypass.',
            steps: [
                'Inspect MariaDB connectivity, storage usage, runtime stack versions, and active session counts.',
                'Retry or clear failed queue jobs and run safe cache/utility maintenance actions.',
                'Enable Maintenance Mode with a custom notice or force-logout non-admin sessions in real time before upgrades or restores.',
            ],
        },
        {
            title: 'Core Account Governance & Verification Security',
            href: '/admin/accounts',
            summary:
                'Provision System Admin and Operations Head accounts with contact numbers, strong passwords, strict single-use email verification, and instant session revocation.',
            steps: [
                'New accounts start Unverified and automatically receive a branded 1-hour single-use verification email.',
                'Editing account details or resetting a password marks the account unverified, force-logs out active sessions instantly via Reverb, and sends a new verification link.',
                'Assign a 6-digit Override PIN for Operations Head accounts (automatically cleared if switched to Admin); the system blocks demoting, deactivating, or archiving your own account or the last active Admin.',
            ],
        },
        {
            title: 'Branding, Security Policies & School Year Rollover',
            href: '/admin/settings',
            summary:
                'Upload or remove the school logo, configure public contacts, receipt headers/footers, Portal PIN lockout rules, retention days, and academic School Years.',
            steps: [
                'Uploaded school logos automatically appear across the workspace, printed reports/slips, and verification emails.',
                'Use inline Edit, Activate, Archive/Unarchive, or Move to Recycle Bin to manage School Year rollovers.',
                'All POS shifts, requisitions, and student rosters automatically follow the active School Year.',
            ],
        },
        {
            title: 'Immutable Audit Trail & Verified Archives',
            href: '/admin/audit-logs',
            summary:
                'Inspect tamper-evident chronological logs across all roles, export filtered CSV reports, and safely archive-and-prune expired logs.',
            steps: [
                'Filter logs by keyword, module, role, actor, or date range and inspect full event payloads.',
                'Use Export CSV (with confirmation summary) to download filtered audit records.',
                'Archive & Prune Expired enforces a hard 90-day minimum floor, requires typing ARCHIVE plus your Admin password, saves a SHA-256 verified CSV archive before pruning, and logs a permanent meta-entry.',
            ],
        },
        {
            title: 'Database Backup & Restore (SHA-256 Verified)',
            href: '/admin/backups',
            summary:
                'Create on-demand mariadb-dump snapshots, upload off-site .SQL files, verify full 64-character SHA-256 checksums, and safely restore databases.',
            steps: [
                'Daily automated backups run at 02:00 via scheduler (retaining the last 7 auto-snapshots) alongside manual snapshots.',
                'Copy full 64-character SHA-256 hashes with one click, download off-site copies, or upload a verified .SQL backup for disaster recovery.',
                'Restores require SHA-256 verification, auto-create a pre_restore safety snapshot, and require typing RESTORE. Deleting a backup permanently removes the file from disk to prevent DB-filesystem desync.',
            ],
        },
        {
            title: 'Recycle Bin & FK-Safe Retention Purge',
            href: '/admin/recycle-bin',
            summary:
                'Search, filter, restore, or permanently purge soft-deleted records across modules while protecting foreign-key linked operational history.',
            steps: [
                'Filter soft-deleted items by module or keyword before restoring them back to active status.',
                'Records still referenced by historical sales, stock ledgers, or requisitions are gracefully protected from hard-delete.',
                'Run expired purges only after confirming records past the configured retention window are no longer needed.',
            ],
        },
        {
            title: 'Read-Only Support Inspection',
            href: '/admin/inspection',
            summary:
                'Troubleshoot operational inventory, POS, requisition, and user records from a strictly read-only Admin view without risking accidental data changes.',
            steps: [
                'Inspect live cross-module records when assisting Operations Head or Staff with discrepancy reports.',
                'All mutation actions remain disabled here to preserve strict role separation.',
            ],
        },
        {
            title: 'Account Profile & Password Security',
            href: '/settings/profile',
            summary:
                'Keep your Admin profile avatar, full name, email address, contact number, and sign-in password up to date.',
            steps: [
                'Update your avatar, display name, email, and contact number under Account Profile (changing email requires re-verification).',
                'Rotate your password under Change Password using the live Password Strength Indicator (8+ chars, upper, lower, number, symbol).',
            ],
        },
    ],
    head: [
        {
            title: 'Executive Dashboard & Live Staff Monitor',
            href: '/head/dashboard',
            summary:
                'Monitor daily and monthly POS revenue, inventory cost valuation, low-stock alerts, pending approval counts, and real-time counter operations.',
            steps: [
                'Click any Action Queue counter (Requisitions, Stock Adjustments, Void Requests, or Unverified Shifts) to jump straight to pending reviews.',
                'Track currently open POS shifts and paginate the latest 50 counter staff actions in the Live Staff Activity Monitor powered by Reverb.',
            ],
        },
        {
            title: 'Reports & Analytics Center (CSV & A4 Print/PDF)',
            href: '/head/reports',
            summary:
                'Generate filtered reports for POS Sales & Remittance, Inventory Valuation, Stock Movement Ledger, Department Requisitions, and Free Student Supplies.',
            steps: [
                'Select Report Type, School Year, and Date Range, then review the confirmation summary before clicking Generate Report.',
                'Use Export CSV for complete datasets (including all Stock Movement Ledger rows beyond the 500-row screen preview) with automatic CSV formula-injection protection.',
                'Use Print / Save PDF to render a dark-mode-proof A4 Landscape report featuring official school letterhead, KPI strip, repeating table headers, and signatory blocks.',
            ],
        },
        {
            title: 'Master Product Catalog & Bulk Actions',
            href: '/head/inventory/products',
            summary:
                'Create and maintain School Supplies for Sale, Office Supplies, and Free Student Kit items with cost/selling prices, low-stock thresholds, and product photos.',
            steps: [
                'Upload product images with live thumbnail preview, or mark an existing image for removal while editing (with Cancel Editing right beside Save Changes).',
                'Filter items by keyword, category, product type, or stock state, and select multiple rows to Bulk Archive to the Recycle Bin.',
            ],
        },
        {
            title: 'Inventory Categories',
            href: '/head/inventory/categories',
            summary:
                'Organize catalog items into structured categories with active/inactive controls to keep product lookup and reports clean.',
            steps: [
                'Create, edit, or toggle active status for categories and search/filter existing groups.',
                'Archive unused categories to the Admin Recycle Bin when no longer needed.',
            ],
        },
        {
            title: 'Supplier Directory & Delivery Tracking',
            href: '/head/inventory/suppliers',
            summary:
                'Maintain accredited vendors in a full-width two-row workspace with inline active/inactive status dots, addresses, contact details, and delivery counts.',
            steps: [
                'Add or edit supplier company names, contact representatives, phone numbers, emails, and addresses in the top form.',
                'Search vendors or filter by status in the directory table below and monitor recorded stock-in deliveries per supplier.',
            ],
        },
        {
            title: 'Digital Stock Card Ledger & Stock-In Receiving',
            href: '/head/inventory/ledger',
            summary:
                'Encode incoming supplier deliveries directly into inventory and audit every stock movement with immutable Balance Before → Balance After tracking.',
            steps: [
                'Record Stock-In deliveries with supplier, DR/Invoice reference number, and remarks; concurrency locks automatically block negative stock balances.',
                'Filter ledger history by product, movement type (POS Sale, Stock-In, Void Return, Adjustment, Requisition, Free Claim), or reference keyword.',
            ],
        },
        {
            title: 'Stock Adjustments & Approval Queue',
            href: '/head/inventory/adjustments',
            summary:
                'Log direct stock corrections (damaged, lost, expired, or audit count variances) and review adjustment requests submitted by counter staff.',
            steps: [
                'Search and filter adjustments by keyword, adjustment type, and status (Pending, Approved, Rejected).',
                'Enter review remarks before approving or rejecting staff requests; approved adjustments atomically update product stock and log to the ledger.',
            ],
        },
        {
            title: 'Printable Barcode Sticker Labels',
            href: '/head/inventory/barcodes',
            summary:
                'Generate and print Code128B barcode sticker sheets in batches for fast barcode scanning at POS checkout and stock-in receiving.',
            steps: [
                'Search active catalog items and customize sticker copy counts per SKU (or use Reset All to 1 / Clear All with confirmation).',
                'Auto-generated SKU barcodes work seamlessly even for products without manufacturer barcodes.',
            ],
        },
        {
            title: 'POS Oversight, Override PIN & Cash Remittance',
            href: '/head/pos',
            summary:
                'Manage your 6-digit Head Override PIN, review staff void requests, verify closed cashier shift remittances, and inspect or reprint POS receipts.',
            steps: [
                'Set or rotate your 6-digit Head Override PIN using your current password to authorize immediate POS voids at the counter.',
                'Compare declared cash against expected cash and variance notes before verifying closed shifts, and use View / Print Receipt under Recent Sales.',
            ],
        },
        {
            title: 'Department Directory, Quotas & Portal PINs',
            href: '/head/departments',
            summary:
                'Register campus offices in a two-row layout with separate Code, Monthly Quota, and PIN Security columns for the public requisition portal.',
            steps: [
                'Set an optional Monthly Quota per department so live monthly spend automatically appears during requisition review.',
                'Rotate expiring 6-digit Portal PINs (revealed once with one-click copy) or unlock departments locked after repeated failed attempts.',
            ],
        },
        {
            title: 'Department Requisitions & A4 Issuance Slips',
            href: '/head/requisitions',
            summary:
                'Approve, partially approve, or reject online portal and walk-in supply requests with live quota monitoring, low-stock warnings, and printable issuance slips.',
            steps: [
                'Check the live Monthly Quota badge and stock availability warnings when setting approved quantities per item.',
                'Open View / Print Issuance Slip on released requisitions to inspect pickup verification (PIN or digital signature) and print a clean A4 Portrait slip with school letterhead and 3-column signatories.',
            ],
        },
        {
            title: 'Student Masterlist (LRN, Strand, Suffix & CSV)',
            href: '/head/students',
            summary:
                'Manage enrolled learners per School Year with separate Student Number and required LRN, Suffix, required Strand, Section filters, and queued CSV imports.',
            steps: [
                'Enroll or edit students individually with Student Number, LRN, Full Name + Suffix, Grade Level, Strand, and Section, or bulk-archive selected rows.',
                'Download the latest CSV Template (including lrn, suffix, and strand), upload rosters for queued import with downloadable Error CSV reports, or Export CSV for the filtered roster.',
            ],
        },
        {
            title: 'Free Student Supplies Campaigns & Claims Drilldown',
            href: '/head/free-supplies',
            summary:
                'Build multi-item free student kit bundles with active schedule windows, track completion progress, and inspect student-level claim statuses.',
            steps: [
                'Create or edit campaigns with target Grade Level, optional Section, start/end schedule dates (releases outside the window are blocked), and kit item quantities.',
                'Click Student Claims on any campaign to search/filter Claimed, Partial, and Unclaimed learners by Student Number, LRN, Full Name, Strand, or Section with live syncing feedback.',
            ],
        },
        {
            title: 'Staff Management & Live Permission Matrix',
            href: '/head/staff',
            summary:
                'Create counter staff accounts with strong passwords, email verification, instant Reverb session revocation, and real-time granular module permissions.',
            steps: [
                'New staff accounts start Unverified and receive a 1-hour single-use verification email; editing details or resetting passwords immediately logs out active sessions via Reverb and requires re-verification.',
                'Toggle module access (POS Counter, Free Kits, Dept Encode/Release, Stock-In) and click Save Matrix; if a staff member is inside a revoked module, they are safely redirected to their dashboard without a 403 error.',
            ],
        },
        {
            title: 'Account Profile & Password Security',
            href: '/settings/profile',
            summary:
                'Keep your Operations Head profile avatar, full name, email address, contact number, and sign-in password up to date.',
            steps: [
                'Update your avatar, display name, email, and contact number under Account Profile (changing email requires re-verification).',
                'Rotate your password under Change Password using the live Password Strength Indicator (8+ chars, upper, lower, number, symbol).',
            ],
        },
    ],
    staff: [
        {
            title: 'Opening & Closing a POS Shift',
            href: '/staff/pos',
            summary:
                'Declare your opening cash float before selling, scan barcodes or search products, and submit end-of-shift cash count for Head verification.',
            steps: [
                'Enter opening cash float to start a shift.',
                'Scan product barcodes and press Enter for instant cart add.',
                'Close your shift at end of day and record any variance notes.',
            ],
        },
        {
            title: 'POS Void Requests & Head Override PIN',
            href: '/staff/pos',
            summary:
                'Void completed receipts either immediately with a Head Override PIN or by submitting an approval request to the Operations Head.',
            steps: [
                'Approved voids automatically return items to inventory and update shift totals.',
            ],
        },
        {
            title: 'Stock-In Receiving & Damage Reporting',
            href: '/staff/stock-in',
            summary:
                'Encode supplier deliveries directly into inventory and submit damaged or missing stock reports for Head review.',
            steps: ['Always enter the DR/Invoice reference number when provided.'],
        },
        {
            title: 'Department Requisitions & Free Student Kits',
            href: '/staff/requisitions',
            summary:
                'Encode walk-in department requests, verify pickup via Dept PIN or digital signature, and release free student kits with double-claim protection.',
            steps: [
                'Partial kit releases track remaining balances automatically.',
                'Completed student claims are permanently locked against duplicate release.',
            ],
        },
    ],
};
