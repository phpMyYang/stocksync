export const PUBLIC_AUTH_TRANSLATIONS = {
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

        // Auth Pages
        'auth.login.head': 'Sign In',
        'auth.login.title': 'Sign in to your account',
        'auth.login.subtitle': 'Enter your assigned role credentials to continue.',
        'auth.email': 'Email Address',
        'auth.password': 'Password',
        'auth.forgot_link': 'Forgot password?',
        'auth.show_password': 'Show password',
        'auth.show_passwords': 'Show passwords',
        'auth.remember_me': 'Remember me',
        'auth.signing_in': 'Signing in...',
        'auth.sign_in': 'Sign In',
        'auth.back_home': 'Back to Home',
        'auth.dept_prompt': 'Department Representative? No account needed.',
        'auth.dept_portal_link': 'Open Department Supply Portal & Status Tracker →',

        'auth.forgot.head': 'Forgot Password',
        'auth.forgot.title': 'Reset your password',
        'auth.forgot.subtitle': 'Enter your account email and we will send a password reset link.',
        'auth.forgot.sending': 'Sending link...',
        'auth.forgot.submit': 'Email Password Reset Link',
        'auth.forgot.back_login': '← Back to Sign In',

        'auth.reset.head': 'Reset Password',
        'auth.reset.title': 'Set a new password',
        'auth.reset.subtitle': 'Create a strong password that meets all security requirements.',
        'auth.reset.new_password': 'New Password',
        'auth.reset.new_placeholder': 'Enter a strong password',
        'auth.reset.confirm_password': 'Confirm Password',
        'auth.reset.confirm_placeholder': 'Re-enter your new password',
        'auth.reset.updating': 'Updating...',
        'auth.reset.submit': 'Reset Password',

        'auth.verify.head': 'Email Verification',
        'auth.verify.title': 'Verify your email address',
        'auth.verify.subtitle':
            'Please confirm your email before accessing your StockSync workspace.',
        'auth.verify.required': 'Verification Required',
        'auth.verify.desc_prefix': 'Your account email',
        'auth.verify.desc_suffix':
            'is not yet verified. Click below to resend a verification link and return to Sign In.',
        'auth.verify.inactive_prefix': 'Your account is currently',
        'auth.verify.inactive_word': 'inactive',
        'auth.verify.inactive_mid': '. After verifying your email, please contact your',
        'auth.verify.inactive_or': 'or',
        'auth.verify.inactive_suffix': 'to activate it.',
        'auth.verify.sending': 'Sending verification email...',
        'auth.verify.resend_btn': 'Resend Verification Email',
        'auth.verify.wrong_account': 'Wrong account?',
        'auth.verify.confirm_resend_title': 'Resend Verification Email?',
        'auth.verify.confirm_resend_msg':
            'Send a fresh verification link to your registered email address?',
        'auth.verify.confirm_resend_btn': 'Resend Email',
        'auth.verify.confirm_signout_title': 'Sign Out?',
        'auth.verify.confirm_signout_msg': 'Return to the sign-in screen now?',

        // Password Strength
        'auth.strength.title': 'Password Strength',
        'auth.strength.enter': 'Enter a password',
        'auth.strength.weak': 'Weak Password',
        'auth.strength.fair': 'Fair Password',
        'auth.strength.good': 'Good (Almost Strong)',
        'auth.strength.strong': 'Strong Password',
        'auth.strength.rule_length': 'At least 8 characters',
        'auth.strength.rule_upper': 'At least 1 uppercase letter (A–Z)',
        'auth.strength.rule_lower': 'At least 1 lowercase letter (a–z)',
        'auth.strength.rule_number': 'At least 1 number (0–9)',
        'auth.strength.rule_symbol': 'At least 1 special character (!@#$%^&*)',
        'auth.strength.match': '✓ Passwords match',
        'auth.strength.mismatch': '✕ Passwords do not match',

        // Department Supply Portal
        'portal.header_title': 'Department Office Supply Portal',
        'portal.header_desc':
            'Browse available office supplies, submit PIN-verified department requests, or track approval and pickup status.',
        'portal.sync_msg': 'Syncing inventory data...',
        'portal.submitted_title': 'Requisition Submitted Successfully',
        'portal.submitted_desc':
            'Save this Reference Number to track approval status and present it during supply pickup.',
        'portal.tab_request': 'Request Office Supplies',
        'portal.tab_track': 'Track Request Status',
        'portal.form_title': 'Department Request Form',
        'portal.dept_label': 'Department',
        'portal.dept_placeholder': 'Select your department...',
        'portal.dept_search': 'Search department or code...',
        'portal.pin_label': 'Department Access PIN (6 Digits)',
        'portal.name_label': 'Your Full Name',
        'portal.name_placeholder': 'e.g., Maria Santos',
        'portal.purpose_label': 'Purpose / Notes',
        'portal.purpose_placeholder': 'e.g., Quarterly examination printing',
        'portal.selected_items': 'Selected Items ({count})',
        'portal.basket_empty_title': 'Your request basket is empty',
        'portal.basket_empty_desc':
            'Tap + Add on office supplies from the catalog to build your requisition.',
        'portal.submitting': 'Submitting Request...',
        'portal.submit_btn': 'Submit Supply Request',
        'portal.confirm_title': 'Submit Department Supply Request?',
        'portal.confirm_msg': 'Your request will be sent to the Operations Head approval queue.',
        'portal.confirm_btn': 'Submit Request',
        'portal.confirm_dept': 'Department',
        'portal.confirm_requester': 'Requester',
        'portal.confirm_items': 'Items',
        'portal.confirm_items_val': '{lines} {{lines|line|lines}} · {units} total qty',

        'portal.catalog_search_label': 'Search Available Office Supplies',
        'portal.catalog_search_placeholder': 'Type supply name or category...',
        'portal.add_btn': 'Add',
        'portal.avail_available': 'Available',
        'portal.avail_limited': 'Limited',
        'portal.avail_out_of_stock': 'Out of Stock',
        'portal.catalog_empty_match_title': 'No matching office supplies',
        'portal.catalog_empty_match_desc':
            'Try another item name or category, or clear your search filter.',
        'portal.catalog_empty_title': 'No office supplies available',
        'portal.catalog_empty_desc':
            'There are currently no active office supplies listed for department requisitions.',
        'portal.clear_search': 'Clear Search',
        'portal.item_label_supplies': 'supplies',

        'portal.tracker_ref_label': 'Requisition Reference Number',
        'portal.tracker_ref_placeholder': 'Enter Reference Number (e.g., REQ-20261218-XXXXXX)',
        'portal.tracker_btn': 'Track Status',
        'portal.tracker_idle_title': 'Enter a Reference Number to track your request',
        'portal.tracker_idle_desc':
            'Paste the REQ-... reference code issued after submitting your department requisition to view approval and pickup status.',
        'portal.tracker_new_btn': 'Submit a New Request',
        'portal.tracker_not_found_title': 'Requisition "{ref}" not found',
        'portal.tracker_not_found_desc':
            'Double-check the reference number for typos or confirm it with the Supply Office.',
        'portal.tracker_retry_btn': 'Try Another Reference',
        'portal.tracker_requested_by': 'Requested by',
        'portal.tracker_submitted': 'Submitted:',
        'portal.tracker_reviewed': 'Reviewed:',
        'portal.tracker_pending': 'Pending',
        'portal.tracker_released': 'Released:',
        'portal.tracker_remarks': 'Head Remarks:',
        'portal.tracker_col_item': 'Supply Item',
        'portal.tracker_col_req': 'Requested',
        'portal.tracker_col_app': 'Approved',
        'portal.tracker_col_rel': 'Released',
        'portal.status_pending': 'Pending',
        'portal.status_approved': 'Approved',
        'portal.status_partially_approved': 'Partially Approved',
        'portal.status_ready_for_pickup': 'Ready for Pickup',
        'portal.status_released': 'Released',
        'portal.status_rejected': 'Rejected',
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

        // Auth Pages
        'auth.login.head': 'Mag-sign In',
        'auth.login.title': 'Mag-sign in sa iyong account',
        'auth.login.subtitle': 'Ilagay ang iyong nakatalagang email at password upang magpatuloy.',
        'auth.email': 'Email Address',
        'auth.password': 'Password',
        'auth.forgot_link': 'Nakalimutan ang password?',
        'auth.show_password': 'Ipakita ang password',
        'auth.show_passwords': 'Ipakita ang mga password',
        'auth.remember_me': 'Tandaan ako',
        'auth.signing_in': 'Nagsa-sign in...',
        'auth.sign_in': 'Mag-sign In',
        'auth.back_home': 'Bumalik sa Home',
        'auth.dept_prompt': 'Kinatawan ng Departamento? Hindi kailangan ng account.',
        'auth.dept_portal_link': 'Buksan ang Portal ng Departamento at Status Tracker →',

        'auth.forgot.head': 'Nakalimutan ang Password',
        'auth.forgot.title': 'I-reset ang iyong password',
        'auth.forgot.subtitle':
            'Ilagay ang email ng iyong account at magpapadala kami ng link para sa password reset.',
        'auth.forgot.sending': 'Nagpapadala ng link...',
        'auth.forgot.submit': 'Ipadala ang Password Reset Link',
        'auth.forgot.back_login': '← Bumalik sa Sign In',

        'auth.reset.head': 'I-reset ang Password',
        'auth.reset.title': 'Magtakda ng bagong password',
        'auth.reset.subtitle':
            'Gumawa ng malakas na password na tumutugon sa lahat ng patakaran sa seguridad.',
        'auth.reset.new_password': 'Bagong Password',
        'auth.reset.new_placeholder': 'Maglagay ng malakas na password',
        'auth.reset.confirm_password': 'Kumpirmahin ang Password',
        'auth.reset.confirm_placeholder': 'Ilagay muli ang bagong password',
        'auth.reset.updating': 'Ina-update...',
        'auth.reset.submit': 'I-reset ang Password',

        'auth.verify.head': 'Beripikasyon ng Email',
        'auth.verify.title': 'Beripikahin ang iyong email address',
        'auth.verify.subtitle':
            'Kumpirmahin muna ang iyong email bago buksan ang iyong StockSync workspace.',
        'auth.verify.required': 'Kailangan ng Beripikasyon',
        'auth.verify.desc_prefix': 'Ang email ng iyong account na',
        'auth.verify.desc_suffix':
            'ay hindi pa beripikado. Pindutin sa ibaba upang magpadala muli ng verification link at bumalik sa Sign In.',
        'auth.verify.inactive_prefix': 'Ang iyong account ay kasalukuyang',
        'auth.verify.inactive_word': 'hindi aktibo',
        'auth.verify.inactive_mid': '. Pagkatapos beripikahin ang email, makipag-ugnayan sa iyong',
        'auth.verify.inactive_or': 'o',
        'auth.verify.inactive_suffix': 'upang ma-activate ito.',
        'auth.verify.sending': 'Nagpapadala ng verification email...',
        'auth.verify.resend_btn': 'Ipadala Muli ang Verification Email',
        'auth.verify.wrong_account': 'Maling account?',
        'auth.verify.confirm_resend_title': 'Ipadala Muli ang Verification Email?',
        'auth.verify.confirm_resend_msg':
            'Magpadala ng panibagong verification link sa iyong nakarehistrong email address?',
        'auth.verify.confirm_resend_btn': 'Ipadala Muli',
        'auth.verify.confirm_signout_title': 'Mag-sign Out?',
        'auth.verify.confirm_signout_msg': 'Bumalik na sa sign-in screen ngayon?',

        // Password Strength
        'auth.strength.title': 'Lakas ng Password',
        'auth.strength.enter': 'Maglagay ng password',
        'auth.strength.weak': 'Mahinang Password',
        'auth.strength.fair': 'Katamtamang Password',
        'auth.strength.good': 'Maganda (Halos Malakas Na)',
        'auth.strength.strong': 'Malakas na Password',
        'auth.strength.rule_length': 'Hindi bababa sa 8 karakter',
        'auth.strength.rule_upper': 'Hindi bababa sa 1 malaking titik (A–Z)',
        'auth.strength.rule_lower': 'Hindi bababa sa 1 maliit na titik (a–z)',
        'auth.strength.rule_number': 'Hindi bababa sa 1 numero (0–9)',
        'auth.strength.rule_symbol': 'Hindi bababa sa 1 espesyal na karakter (!@#$%^&*)',
        'auth.strength.match': '✓ Magkatugma ang mga password',
        'auth.strength.mismatch': '✕ Hindi magkatugma ang mga password',

        // Department Supply Portal
        'portal.header_title': 'Portal ng Office Supply para sa Departamento',
        'portal.header_desc':
            'Tingnan ang mga available na office supply, magsumite ng PIN-verified na kahilingan, o i-track ang aprubasyon at pickup.',
        'portal.sync_msg': 'Sini-sync ang imbentaryo...',
        'portal.submitted_title': 'Matagumpay na Naisumite ang Requisition',
        'portal.submitted_desc':
            'Itabi ang Reference Number na ito upang i-track ang aprubasyon at ipakita kapag kukunin na ang mga gamit.',
        'portal.tab_request': 'Mag-request ng Office Supplies',
        'portal.tab_track': 'I-track ang Status ng Request',
        'portal.form_title': 'Form ng Kahilingan ng Departamento',
        'portal.dept_label': 'Departamento',
        'portal.dept_placeholder': 'Piliin ang iyong departamento...',
        'portal.dept_search': 'Maghanap ng departamento o code...',
        'portal.pin_label': 'Department Access PIN (6 na Numero)',
        'portal.name_label': 'Iyong Buong Pangalan',
        'portal.name_placeholder': 'hal. Maria Santos',
        'portal.purpose_label': 'Layunin / Tala',
        'portal.purpose_placeholder': 'hal. Pag-print ng pagsusulit sa kwarter',
        'portal.selected_items': 'Mga Napiling Gamit ({count})',
        'portal.basket_empty_title': 'Walang laman ang iyong basket',
        'portal.basket_empty_desc':
            'Pindutin ang + Idagdag sa mga office supply mula sa katalogo upang buuin ang iyong request.',
        'portal.submitting': 'Isinusumite ang Request...',
        'portal.submit_btn': 'Isumite ang Supply Request',
        'portal.confirm_title': 'Isumite ang Supply Request ng Departamento?',
        'portal.confirm_msg':
            'Ipapadala ang iyong kahilingan sa pila ng aprubasyon ng Operations Head.',
        'portal.confirm_btn': 'Isumite ang Request',
        'portal.confirm_dept': 'Departamento',
        'portal.confirm_requester': 'Nag-request',
        'portal.confirm_items': 'Mga Gamit',
        'portal.confirm_items_val': '{lines} linya · {units} kabuuang dami',

        'portal.catalog_search_label': 'Maghanap ng Available na Office Supplies',
        'portal.catalog_search_placeholder': 'I-type ang pangalan ng gamit o kategorya...',
        'portal.add_btn': 'Idagdag',
        'portal.avail_available': 'Available',
        'portal.avail_limited': 'Limitado',
        'portal.avail_out_of_stock': 'Ubos na ang Stock',
        'portal.catalog_empty_match_title': 'Walang tugmang office supplies',
        'portal.catalog_empty_match_desc':
            'Subukan ang ibang pangalan o kategorya, o burahin ang iyong filter sa paghahanap.',
        'portal.catalog_empty_title': 'Walang available na office supplies',
        'portal.catalog_empty_desc':
            'Wala pang aktibong office supplies na nakalista para sa mga departamento sa ngayon.',
        'portal.clear_search': 'Burahin ang Hanap',
        'portal.item_label_supplies': 'mga supply',

        'portal.tracker_ref_label': 'Requisition Reference Number',
        'portal.tracker_ref_placeholder': 'Ilagay ang Reference Number (hal. REQ-20261218-XXXXXX)',
        'portal.tracker_btn': 'Tingnan ang Status',
        'portal.tracker_idle_title': 'Maglagay ng Reference Number para i-track ang request',
        'portal.tracker_idle_desc':
            'I-paste ang REQ-... code na ibinigay pagkatapos magsumite ng kahilingan upang makita ang status ng aprubasyon at pickup.',
        'portal.tracker_new_btn': 'Magsumite ng Bagong Request',
        'portal.tracker_not_found_title': 'Hindi nahanap ang requisition na "{ref}"',
        'portal.tracker_not_found_desc':
            'Suriin muli ang reference number kung may maling letra o itanong sa Supply Office.',
        'portal.tracker_retry_btn': 'Subukan ang Ibang Reference',
        'portal.tracker_requested_by': 'Ni-request ni',
        'portal.tracker_submitted': 'Isinumite:',
        'portal.tracker_reviewed': 'Nasuri:',
        'portal.tracker_pending': 'Nakabinbin',
        'portal.tracker_released': 'Nailabas:',
        'portal.tracker_remarks': 'Tala ng Head:',
        'portal.tracker_col_item': 'Supply Item',
        'portal.tracker_col_req': 'Hiniling',
        'portal.tracker_col_app': 'Aprubado',
        'portal.tracker_col_rel': 'Nailabas',
        'portal.status_pending': 'Nakabinbin',
        'portal.status_approved': 'Aprubado',
        'portal.status_partially_approved': 'Bahagyang Aprubado',
        'portal.status_ready_for_pickup': 'Handa nang Kunin',
        'portal.status_released': 'Nailabas Na',
        'portal.status_rejected': 'Hindi Naaprubahan',
    },
};
