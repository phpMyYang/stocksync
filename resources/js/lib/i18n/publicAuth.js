export const PUBLIC_AUTH_TRANSLATIONS = {
    en: {
        // Landing Hero & CTA
        'landing.head_title': 'School Inventory, POS & Supply Releasing',
        'landing.hero.suite_fallback': 'School Operations Suite',
        'landing.hero.title_main': 'School Inventory, POS & Supply Releasing —',
        'landing.hero.title_accent': 'All in Sync.',
        'landing.hero.desc_before':
            'Manage paid school supplies checkout, PIN-protected department requisitions, and free student kit distributions for',
        'landing.hero.desc_after':
            'with real-time stock accuracy and complete audit accountability.',
        'landing.hero.cta_workspace': 'Open My Workspace',
        'landing.hero.cta_signin': 'Sign In to Workspace',
        'landing.hero.cta_portal': 'Department Supply Portal',
        'landing.hero.track_placeholder': 'Track Dept Request (e.g., REQ-20261219-XXXXXX)',
        'landing.hero.track_btn': 'Track Status',
        'landing.cta.title': 'Ready to access {school} operations?',
        'landing.cta.desc':
            'Authorized Admin, Operations Head, and Counter Staff can sign in directly, while departments can request or track office supplies using their assigned 6-digit PIN.',
        'landing.cta.go_dashboard': 'Go to Dashboard',
        'landing.cta.sign_in': 'Sign In',
        'landing.cta.request_supplies': 'Request Supplies',

        // Landing Hero Preview
        'landing.preview.live_ws': 'Live WebSockets',
        'landing.preview.card1.title': 'School Supplies POS',
        'landing.preview.card1.meta': 'Barcode scan · Shift cash drawer · PIN voiding',
        'landing.preview.card1.badge': 'Counter Ready',
        'landing.preview.card2.title': 'Department Requisitions',
        'landing.preview.card2.meta': '6-Digit PIN portal · Partial approval · Signature pad',
        'landing.preview.card2.badge': 'Zero Account',
        'landing.preview.card3.title': 'Free Student Supply Kits',
        'landing.preview.card3.meta': 'Queued CSV masterlist · Grade/section tracker',
        'landing.preview.card3.badge': 'Double-Claim Lock',
        'landing.preview.card4.title': 'Digital Stock Card Ledger',
        'landing.preview.card4.meta': 'Atomic balances · Code128B labels · Low-stock alerts',
        'landing.preview.card4.badge': 'Real-Time Sync',
        'landing.preview.security': 'Argon2id · Strict RBAC · Immutable Audit Trail',
        'landing.preview.version': 'v2.0 Ready',

        // Landing Feature Sections
        'landing.modules.eyebrow': 'Core Modules',
        'landing.modules.title': 'Built for real campus supply operations',
        'landing.modules.subtitle':
            'One unified platform covering paid school supplies, internal office requisitions, and free student kit distributions.',
        'landing.mod1.title': 'School Supplies POS & Remittance',
        'landing.mod1.desc':
            'Fast barcode/SKU checkout, shift opening float & expected drawer tracking, printable receipts, and rate-limited Head Override PIN voiding.',
        'landing.mod2.title': 'Master Catalog & Digital Stock Card',
        'landing.mod2.desc':
            'Every stock-in, sale, adjustment, and release writes atomically to a concurrency-safe ledger with printable Code128B barcode sheets.',
        'landing.mod3.title': 'PIN-Protected Department Portal',
        'landing.mod3.desc':
            'Offices submit supply requests using a 6-digit Department PIN—no user accounts needed—with live Reference # tracking and signature-verified pickup.',
        'landing.mod4.title': 'Free Student Kits & Double-Claim Lock',
        'landing.mod4.desc':
            'Import students via queued CSV with duplicate detection, track completion per grade/section, and prevent duplicate kit claims automatically.',
        'landing.mod5.title': 'Executive Dashboards & Live Monitor',
        'landing.mod5.desc':
            'Real-time Reverb alerts for low stock, pending approvals, closed shifts, and live counter activity across the entire campus.',
        'landing.mod6.title': 'School-Branded Reports & CSV Exports',
        'landing.mod6.desc':
            'Generate printable A4 reports and instant CSV downloads for POS sales, inventory valuation, stock ledger, requisitions, and free supply campaigns.',

        'landing.workflow.eyebrow': 'How It Works',
        'landing.workflow.title': 'From delivery receipt to verified release',
        'landing.workflow.step_label': 'STEP',
        'landing.step1.title': 'Receive & Classify Stock',
        'landing.step1.desc':
            'Tag items cleanly into School Supplies for Sale, Office Supplies, or Free Student Kits with automated SKU/barcode generation.',
        'landing.step2.title': 'Sell, Approve & Release',
        'landing.step2.desc':
            'Process counter sales on POS, review PIN-submitted department requests, and release student kits with real-time stock deductions.',
        'landing.step3.title': 'Reconcile & Audit Live',
        'landing.step3.desc':
            'Verify end-of-shift cash declarations, monitor staff operations in real time, and back up the database with SHA-256 integrity checks.',

        'landing.roles.eyebrow': 'Strict Role Separation',
        'landing.roles.title': 'Clear boundaries for every user',
        'landing.role1.name': 'System Admin',
        'landing.role1.p1': 'System health, school year rollover & branding',
        'landing.role1.p2': 'SHA-256 database backups & one-click restore',
        'landing.role1.p3': 'Immutable audit logs, Recycle Bin & maintenance mode',
        'landing.role2.name': 'Operations Head',
        'landing.role2.p1': 'Master catalog, stock adjustments & POS shift verification',
        'landing.role2.p2': 'Department PIN management & requisition approvals',
        'landing.role2.p3': 'Live Staff Permission Matrix, analytics & reports',
        'landing.role3.name': 'Counter Staff',
        'landing.role3.p1': 'Dynamic workspace controlled live by Head permissions',
        'landing.role3.p2': 'POS counter, stock-in receiving & shift transaction logs',
        'landing.role3.p3': 'Verified department releasing & student kit claims',
        'landing.role4.name': 'Department Reps',
        'landing.role4.p1': 'Zero account setup — access via 6-digit Department PIN',
        'landing.role4.p2': 'Browse active office supplies with clear availability tags',
        'landing.role4.p3': 'Track approval & pickup readiness using Reference #',

        // Landing FAQ
        'landing.faq.eyebrow': 'Frequently Asked Questions',
        'landing.faq.title': 'Quick answers for campus users',
        'landing.faq.subtitle':
            'Everything departments, staff, and administrators need to know about using StockSync.',
        'landing.faq1.q':
            'Do department representatives need a StockSync user account to request office supplies?',
        'landing.faq1.a':
            'No. Department representatives only need their assigned 6-digit Department Access PIN from the Operations Head. Simply open the Department Supply Portal, choose your office, enter the PIN, and submit your request.',
        'landing.faq2.q':
            'How do I check if my department supply request is already approved or ready for pickup?',
        'landing.faq2.a':
            'Enter your Reference Number (e.g., REQ-20261219-XXXXXX) in the Track Dept Request bar on the Home section or inside the Department Portal’s Track Request Status tab to see live review remarks and approved quantities.',
        'landing.faq3.q':
            'What happens if a Department PIN is entered incorrectly multiple times or expires?',
        'landing.faq3.a':
            'For security, repeated invalid PIN attempts trigger a temporary lockout configured by the System Admin. Contact the Operations Head to unlock the department PIN or rotate a fresh 6-digit PIN.',
        'landing.faq4.q':
            'How does StockSync prevent duplicate claims during Free Student Supplies distribution?',
        'landing.faq4.a':
            'Every campaign enforces a database-backed Double-Claim Lock per student per campaign. Staff can release full or partial kits, and once a student’s entitled items are completely issued, further release attempts are automatically blocked.',
        'landing.faq5.q':
            'Can Counter Staff void a POS receipt or edit product prices on their own?',
        'landing.faq5.a':
            'No. Product pricing and catalog controls are strictly limited to the Operations Head. Voiding a completed POS sale requires either a live 6-digit Head Override PIN at the counter or submitting a Void Request for Head approval.',
        'landing.faq6.q':
            'How are student records, digital signatures, and transaction logs protected?',
        'landing.faq6.a':
            'StockSync follows RA 10173 (Philippine Data Privacy Act) principles with Argon2id/bcrypt credential hashing, strict role-based access control, immutable audit trails, and SHA-256 verified database backups.',

        // Landing Footer
        'landing.footer.powered': 'Powered by StockSync v2',
        'landing.footer.desc_fallback':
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

        // Auth Pages
        'auth.email': 'Email Address',
        'auth.password': 'Password',
        'auth.new_password': 'New Password',
        'auth.confirm_password': 'Confirm Password',
        'auth.show_password': 'Show password',
        'auth.show_passwords': 'Show passwords',
        'auth.remember_me': 'Remember me',
        'auth.forgot_link': 'Forgot password?',
        'auth.back_home': 'Back to Home',
        'auth.back_signin': '← Back to Sign In',

        'auth.login.head': 'Sign In',
        'auth.login.title': 'Sign in to your account',
        'auth.login.subtitle': 'Enter your assigned role credentials to continue.',
        'auth.login.btn': 'Sign In',
        'auth.login.btn_loading': 'Signing in...',
        'auth.login.dept_prompt': 'Department Representative? No account needed.',
        'auth.login.dept_btn': 'Open Department Supply Portal & Status Tracker →',

        'auth.forgot.head': 'Forgot Password',
        'auth.forgot.title': 'Reset your password',
        'auth.forgot.subtitle': 'Enter your account email and we will send a password reset link.',
        'auth.forgot.btn': 'Email Password Reset Link',
        'auth.forgot.btn_loading': 'Sending link...',

        'auth.reset.head': 'Reset Password',
        'auth.reset.title': 'Set a new password',
        'auth.reset.subtitle': 'Create a strong password that meets all security requirements.',
        'auth.reset.placeholder_new': 'Enter a strong password',
        'auth.reset.placeholder_confirm': 'Re-enter your new password',
        'auth.reset.btn': 'Reset Password',
        'auth.reset.btn_loading': 'Updating...',

        'auth.verify.head': 'Email Verification',
        'auth.verify.title': 'Verify your email address',
        'auth.verify.subtitle':
            'Please confirm your email before accessing your StockSync workspace.',
        'auth.verify.box_title': 'Verification Required',
        'auth.verify.box_before': 'Your account email',
        'auth.verify.box_after':
            'is not yet verified. Click below to resend a verification link and return to Sign In.',
        'auth.verify.inactive_1': 'Your account is currently',
        'auth.verify.inactive_word': 'inactive',
        'auth.verify.inactive_2': '. After verifying your email, please contact your',
        'auth.verify.inactive_or': 'or',
        'auth.verify.inactive_3': 'to activate it.',
        'auth.verify.btn': 'Resend Verification Email',
        'auth.verify.btn_loading': 'Sending verification email...',
        'auth.verify.wrong_account': 'Wrong account?',
        'auth.verify.confirm_title': 'Resend Verification Email?',
        'auth.verify.confirm_msg':
            'Send a fresh verification link to your registered email address?',
        'auth.verify.confirm_btn': 'Resend Email',
        'auth.verify.signout_title': 'Sign Out?',
        'auth.verify.signout_msg': 'Return to the sign-in screen now?',

        // Password Strength Indicator
        'pw.heading': 'Password Strength',
        'pw.rule.length': 'At least 8 characters',
        'pw.rule.upper': 'At least 1 uppercase letter (A–Z)',
        'pw.rule.lower': 'At least 1 lowercase letter (a–z)',
        'pw.rule.number': 'At least 1 number (0–9)',
        'pw.rule.symbol': 'At least 1 special character (!@#$%^&*)',
        'pw.level.empty': 'Enter a password',
        'pw.level.weak': 'Weak Password',
        'pw.level.fair': 'Fair Password',
        'pw.level.good': 'Good (Almost Strong)',
        'pw.level.strong': 'Strong Password',
        'pw.match_yes': '✓ Passwords match',
        'pw.match_no': '✕ Passwords do not match',

        // Error Page
        'error.403': 'Access Forbidden',
        'error.404': 'Page Not Found',
        'error.429': 'Too Many Requests',
        'error.500': 'Server Error',
        'error.503': 'Service Unavailable',
        'error.fallback_title': 'Unexpected Error',
        'error.fallback_msg': 'Please try again or return to the dashboard.',

        // Department Supply Portal
        'portal.header.title': 'Department Office Supply Portal',
        'portal.header.desc':
            'Browse available office supplies, submit PIN-verified department requests, or track approval and pickup status.',
        'portal.submitted.label': 'Requisition Submitted Successfully',
        'portal.submitted.note':
            'Save this Reference Number to track approval status and present it during supply pickup.',
        'portal.tab.request': 'Request Office Supplies',
        'portal.tab.track': 'Track Request Status',
        'portal.catalog.search_label': 'Search Available Office Supplies',
        'portal.catalog.search_placeholder': 'Type supply name or category...',
        'portal.catalog.add': 'Add',
        'portal.catalog.empty_filtered_title': 'No matching office supplies',
        'portal.catalog.empty_filtered_desc':
            'Try another item name or category, or clear your search filter.',
        'portal.catalog.empty_title': 'No office supplies available',
        'portal.catalog.empty_desc':
            'There are currently no active office supplies listed for department requisitions.',
        'portal.catalog.clear_search': 'Clear Search',
        'portal.catalog.item_label': 'supplies',
        'portal.avail.available': 'Available',
        'portal.avail.limited': 'Limited',
        'portal.avail.out_of_stock': 'Out of Stock',

        'portal.form.title': 'Department Request Form',
        'portal.form.dept': 'Department',
        'portal.form.dept_placeholder': 'Select your department...',
        'portal.form.dept_search': 'Search department or code...',
        'portal.form.pin': 'Department Access PIN (6 Digits)',
        'portal.form.requester': 'Your Full Name',
        'portal.form.requester_placeholder': 'e.g., Maria Santos',
        'portal.form.purpose': 'Purpose / Notes',
        'portal.form.purpose_placeholder': 'e.g., Quarterly examination printing',
        'portal.form.selected_items': 'Selected Items ({count})',
        'portal.form.basket_empty_title': 'Your request basket is empty',
        'portal.form.basket_empty_desc':
            'Tap + Add on office supplies from the catalog to build your requisition.',
        'portal.form.submit': 'Submit Supply Request',
        'portal.form.submitting': 'Submitting Request...',
        'portal.form.confirm_title': 'Submit Department Supply Request?',
        'portal.form.confirm_msg':
            'Your request will be sent to the Operations Head approval queue.',
        'portal.form.confirm_btn': 'Submit Request',
        'portal.form.confirm_items': '{lines} {{lines|line|lines}} · {qty} total qty',

        'portal.tracker.label': 'Requisition Reference Number',
        'portal.tracker.placeholder': 'Enter Reference Number (e.g., REQ-20261218-XXXXXX)',
        'portal.tracker.btn': 'Track Status',
        'portal.tracker.idle_title': 'Enter a Reference Number to track your request',
        'portal.tracker.idle_desc':
            'Paste the REQ-... reference code issued after submitting your department requisition to view approval and pickup status.',
        'portal.tracker.new_btn': 'Submit a New Request',
        'portal.tracker.not_found_title': 'Requisition "{ref}" not found',
        'portal.tracker.not_found_desc':
            'Double-check the reference number for typos or confirm it with the Supply Office.',
        'portal.tracker.retry_btn': 'Try Another Reference',
        'portal.tracker.requested_by': 'Requested by',
        'portal.tracker.submitted': 'Submitted:',
        'portal.tracker.reviewed': 'Reviewed:',
        'portal.tracker.pending': 'Pending',
        'portal.tracker.released': 'Released:',
        'portal.tracker.head_remarks': 'Head Remarks:',
        'portal.tracker.col_item': 'Supply Item',
        'portal.tracker.col_requested': 'Requested',
        'portal.tracker.col_approved': 'Approved',
        'portal.tracker.col_released': 'Released',
        'portal.status.pending': 'Pending',
        'portal.status.approved': 'Approved',
        'portal.status.partially_approved': 'Partially Approved',
        'portal.status.ready_for_pickup': 'Ready for Pickup',
        'portal.status.released': 'Released',
        'portal.status.rejected': 'Rejected',
    },
    fil: {
        // Landing Hero & CTA
        'landing.head_title': 'Imbentaryo ng Paaralan, POS at Pamamahagi ng Supply',
        'landing.hero.suite_fallback': 'Sistema ng Operasyon sa Paaralan',
        'landing.hero.title_main': 'Imbentaryo, POS at Pamamahagi ng Supply —',
        'landing.hero.title_accent': 'Lahat Sabay-Sabay.',
        'landing.hero.desc_before':
            'Pamahalaan ang benta ng school supplies, mga requisition ng departamento na protektado ng PIN, at pamamahagi ng libreng kit ng estudyante para sa',
        'landing.hero.desc_after': 'nang may real-time na stock at kumpletong audit trail.',
        'landing.hero.cta_workspace': 'Buksan ang Workspace Ko',
        'landing.hero.cta_signin': 'Mag-sign In sa Workspace',
        'landing.hero.cta_portal': 'Portal ng Supply ng Departamento',
        'landing.hero.track_placeholder': 'Subaybayan ang Request (hal., REQ-20261219-XXXXXX)',
        'landing.hero.track_btn': 'Suriin ang Status',
        'landing.cta.title': 'Handa na bang gamitin ang operasyon ng {school}?',
        'landing.cta.desc':
            'Maaaring mag-sign in nang direkta ang awtorisadong Admin, Operations Head, at Counter Staff, habang ang mga departamento ay maaaring mag-request o mag-track ng supply gamit ang kanilang 6-digit PIN.',
        'landing.cta.go_dashboard': 'Pumunta sa Dashboard',
        'landing.cta.sign_in': 'Mag-sign In',
        'landing.cta.request_supplies': 'Mag-request ng Supply',

        // Landing Hero Preview
        'landing.preview.live_ws': 'Live na WebSockets',
        'landing.preview.card1.title': 'POS ng School Supplies',
        'landing.preview.card1.meta': 'Barcode scan · Shift cash drawer · PIN voiding',
        'landing.preview.card1.badge': 'Handa sa Counter',
        'landing.preview.card2.title': 'Requisition ng Departamento',
        'landing.preview.card2.meta': '6-Digit PIN portal · Partial approval · Signature pad',
        'landing.preview.card2.badge': 'Walang Account',
        'landing.preview.card3.title': 'Libreng Supply Kit ng Estudyante',
        'landing.preview.card3.meta': 'Queued CSV masterlist · Tracker bawat baitang/seksyon',
        'landing.preview.card3.badge': 'Double-Claim Lock',
        'landing.preview.card4.title': 'Digital Stock Card Ledger',
        'landing.preview.card4.meta': 'Eksaktong balanse · Code128B label · Low-stock alert',
        'landing.preview.card4.badge': 'Real-Time Sync',
        'landing.preview.security': 'Argon2id · Mahigpit na RBAC · Hindi Nababagong Audit Trail',
        'landing.preview.version': 'v2.0 Handa',

        // Landing Feature Sections
        'landing.modules.eyebrow': 'Mga Pangunahing Module',
        'landing.modules.title': 'Ginawa para sa totoong operasyon ng paaralan',
        'landing.modules.subtitle':
            'Isang pinagsamang platform para sa bayad na school supplies, requisition ng opisina, at libreng kit ng mga estudyante.',
        'landing.mod1.title': 'POS ng School Supplies at Remittance',
        'landing.mod1.desc':
            'Mabilis na barcode/SKU checkout, pagsubaybay sa opening float at cash drawer, napi-print na resibo, at Head Override PIN para sa voiding.',
        'landing.mod2.title': 'Master Katalogo at Digital Stock Card',
        'landing.mod2.desc':
            'Bawat stock-in, benta, adjustment, at release ay awtomatikong naitatala sa ligtas na ledger na may napi-print na Code128B barcode.',
        'landing.mod3.title': 'Portal ng Departamento na may PIN',
        'landing.mod3.desc':
            'Magpadala ng request ang mga opisina gamit ang 6-digit PIN—hindi na kailangan ng account—may live Reference # tracker at pirma sa pickup.',
        'landing.mod4.title': 'Libreng Kit ng Estudyante at Double-Claim Lock',
        'landing.mod4.desc':
            'Mag-import ng estudyante gamit ang CSV na may duplicate detection, subaybayan bawat baitang/seksyon, at pigilan ang dobleng pagkuha.',
        'landing.mod5.title': 'Executive Dashboard at Live Monitor',
        'landing.mod5.desc':
            'Real-time na Reverb alert para sa low stock, nakabinbing aprubasyon, saradong shift, at aktibidad ng counter sa buong kampus.',
        'landing.mod6.title': 'Opisyal na Ulat at CSV Export',
        'landing.mod6.desc':
            'Bumuo ng napi-print na A4 report at agarang CSV download para sa benta sa POS, halaga ng imbentaryo, ledger, requisition, at libreng kit.',

        'landing.workflow.eyebrow': 'Paano Ito Gumagana',
        'landing.workflow.title': 'Mula sa pagtanggap ng delivery hanggang beripikadong release',
        'landing.workflow.step_label': 'HAKBANG',
        'landing.step1.title': 'Tanggapin at Uriin ang Stock',
        'landing.step1.desc':
            'I-tag nang malinaw ang mga gamit bilang School Supplies for Sale, Office Supplies, o Free Student Kits na may awtomatikong SKU/barcode.',
        'landing.step2.title': 'Magbenta, Mag-apruba at Mag-release',
        'landing.step2.desc':
            'Magproseso ng benta sa POS, suriin ang mga request ng departamento, at maglabas ng libreng kit nang may real-time na bawas sa stock.',
        'landing.step3.title': 'I-reconcile at I-audit nang Live',
        'landing.step3.desc':
            'Beripikahin ang cash declaration pagkatapos ng shift, subaybayan ang mga kawani nang live, at mag-backup ng database na may SHA-256.',

        'landing.roles.eyebrow': 'Mahigpit na Paghihiwalay ng Tungkulín',
        'landing.roles.title': 'Malinaw na hangganan para sa bawat user',
        'landing.role1.name': 'Tagapamahala ng Sistema',
        'landing.role1.p1': 'Kalusugan ng sistema, school year rollover at branding',
        'landing.role1.p2': 'SHA-256 database backup at isang-click na restore',
        'landing.role1.p3': 'Hindi nababagong audit log, Recycle Bin at maintenance mode',
        'landing.role2.name': 'Puno ng Operasyon',
        'landing.role2.p1': 'Master katalogo, stock adjustment at beripikasyon ng POS shift',
        'landing.role2.p2': 'Pamamahala ng Department PIN at pag-apruba ng requisition',
        'landing.role2.p3': 'Live Staff Permission Matrix, analitiks at mga ulat',
        'landing.role3.name': 'Kawani sa Counter',
        'landing.role3.p1': 'Workspace na kontrolado nang live ng pahintulot ng Head',
        'landing.role3.p2': 'POS counter, pagtanggap ng stock-in at tala ng shift',
        'landing.role3.p3': 'Beripikadong paglabas ng requisition at libreng kit',
        'landing.role4.name': 'Kinatawan ng Departamento',
        'landing.role4.p1': 'Walang account na kailangan — gamit lang ang 6-digit PIN',
        'landing.role4.p2': 'Tingnan ang mga office supply na may malinaw na availability tag',
        'landing.role4.p3': 'Subaybayan ang aprubasyon at pickup gamit ang Reference #',

        // Landing FAQ
        'landing.faq.eyebrow': 'Mga Madalas Itanong',
        'landing.faq.title': 'Mabilisang sagot para sa mga gumagamit sa kampus',
        'landing.faq.subtitle':
            'Lahat ng kailangang malaman ng mga departamento, kawani, at admin sa paggamit ng StockSync.',
        'landing.faq1.q':
            'Kailangan ba ng StockSync account ng kinatawan ng departamento para mag-request ng office supplies?',
        'landing.faq1.a':
            'Hindi. Kailangan lamang nila ang nakatalagang 6-digit Department Access PIN mula sa Operations Head. Buksan lang ang Department Supply Portal, piliin ang opisina, ilagay ang PIN, at isumite ang request.',
        'landing.faq2.q':
            'Paano ko malalaman kung aprubado o handa nang kunin ang supply request ng aming departamento?',
        'landing.faq2.a':
            'Ilagay ang iyong Reference Number (hal., REQ-20261219-XXXXXX) sa Track Dept Request bar sa Home o sa tab na Subaybayan ang Status sa Department Portal upang makita ang puna at aprubadong dami.',
        'landing.faq3.q':
            'Ano ang mangyayari kung maraming beses na maling PIN ang nailagay o nag-expire ito?',
        'landing.faq3.a':
            'Para sa seguridad, pansamantalang mala-lock ang PIN kapag sunod-sunod ang maling pagsubok. Makipag-ugnayan sa Operations Head para i-unlock o magpalit ng bagong 6-digit PIN.',
        'landing.faq4.q':
            'Paano pinipigilan ng StockSync ang dobleng pagkuha sa pamamahagi ng Libreng Supply Kit?',
        'landing.faq4.a':
            'Bawat kampanya ay may Double-Claim Lock sa database para sa bawat estudyante. Maaaring mag-release nang buo o bahagi, at kapag kumpleto na ang nakuha ng estudyante ay awtomatikong hinaharang ang karagdagang release.',
        'landing.faq5.q':
            'Maaari bang mag-void ng resibo sa POS o magbago ng presyo ang Counter Staff nang mag-isa?',
        'landing.faq5.a':
            'Hindi. Ang presyo at kontrol sa katalogo ay para lamang sa Operations Head. Ang pag-void ng nakumpletong benta ay nangangailangan ng 6-digit Head Override PIN o Void Request na aaprubahan ng Head.',
        'landing.faq6.q':
            'Paano pinoprotektahan ang tala ng estudyante, digital signature, at transaction logs?',
        'landing.faq6.a':
            'Sumusunod ang StockSync sa RA 10173 (Data Privacy Act of the Philippines) gamit ang Argon2id/bcrypt hashing, mahigpit na role-based access, hindi nababagong audit trail, at SHA-256 verified backups.',

        // Landing Footer
        'landing.footer.powered': 'Pinapagana ng StockSync v2',
        'landing.footer.desc_fallback':
            'Pinagsamang imbentaryo ng paaralan, POS sa counter, requisition ng departamento, at pamamahagi ng libreng kit.',
        'landing.footer.quick_links': 'Mabilisang Link',
        'landing.footer.link_home': 'Tahanan',
        'landing.footer.link_modules': 'Mga Pangunahing Module',
        'landing.footer.link_workflow': 'Paano Ito Gumagana',
        'landing.footer.link_roles': 'Mga Tungkulín',
        'landing.footer.link_faq': 'Mga Madalas Itanong',
        'landing.footer.link_portal': 'Portal ng Supply ng Departamento →',
        'landing.footer.contact_us': 'Makipag-ugnayan',
        'landing.footer.mobile': '(Mobile)',
        'landing.footer.tel': '(Tel)',
        'landing.footer.follow_us': 'Sundan Kami',
        'landing.footer.open_dashboard': 'Buksan ang Dashboard →',
        'landing.footer.staff_login': 'Login ng Staff / Admin →',

        // Auth Pages
        'auth.email': 'Email Address',
        'auth.password': 'Password',
        'auth.new_password': 'Bagong Password',
        'auth.confirm_password': 'Kumpirmahin ang Password',
        'auth.show_password': 'Ipakita ang password',
        'auth.show_passwords': 'Ipakita ang mga password',
        'auth.remember_me': 'Tandaan ako',
        'auth.forgot_link': 'Nakalimutan ang password?',
        'auth.back_home': 'Bumalik sa Home',
        'auth.back_signin': '← Bumalik sa Mag-sign In',

        'auth.login.head': 'Mag-sign In',
        'auth.login.title': 'Mag-sign in sa iyong account',
        'auth.login.subtitle': 'Ilagay ang iyong itinalagang kredensyal upang magpatuloy.',
        'auth.login.btn': 'Mag-sign In',
        'auth.login.btn_loading': 'Nagla-log in...',
        'auth.login.dept_prompt': 'Kinatawan ng Departamento? Hindi kailangan ng account.',
        'auth.login.dept_btn': 'Buksan ang Department Supply Portal at Status Tracker →',

        'auth.forgot.head': 'Nakalimutan ang Password',
        'auth.forgot.title': 'I-reset ang iyong password',
        'auth.forgot.subtitle':
            'Ilagay ang email ng iyong account at magpapadala kami ng link para sa pag-reset ng password.',
        'auth.forgot.btn': 'Ipadala ang Password Reset Link',
        'auth.forgot.btn_loading': 'Nagpapadala ng link...',

        'auth.reset.head': 'I-reset ang Password',
        'auth.reset.title': 'Magtakda ng bagong password',
        'auth.reset.subtitle':
            'Gumawa ng matibay na password na nakakatugon sa lahat ng pamantayan sa seguridad.',
        'auth.reset.placeholder_new': 'Maglagay ng matibay na password',
        'auth.reset.placeholder_confirm': 'Ilagay muli ang bagong password',
        'auth.reset.btn': 'I-reset ang Password',
        'auth.reset.btn_loading': 'Ina-update...',

        'auth.verify.head': 'Beripikasyon ng Email',
        'auth.verify.title': 'Beripikahin ang iyong email address',
        'auth.verify.subtitle':
            'Pakikumpirma muna ang iyong email bago pumasok sa iyong StockSync workspace.',
        'auth.verify.box_title': 'Kailangan ng Beripikasyon',
        'auth.verify.box_before': 'Ang email ng iyong account na',
        'auth.verify.box_after':
            'ay hindi pa beripikado. I-click sa ibaba upang magpadala ulit ng verification link at bumalik sa Sign In.',
        'auth.verify.inactive_1': 'Kasalukuyang',
        'auth.verify.inactive_word': 'hindi aktibo',
        'auth.verify.inactive_2':
            'ang iyong account. Pagkatapos maberipika ang email, makipag-ugnayan sa iyong',
        'auth.verify.inactive_or': 'o',
        'auth.verify.inactive_3': 'upang ma-activate ito.',
        'auth.verify.btn': 'Ipadala Ulit ang Verification Email',
        'auth.verify.btn_loading': 'Nagpapadala ng verification email...',
        'auth.verify.wrong_account': 'Maling account?',
        'auth.verify.confirm_title': 'Ipadala Ulit ang Verification Email?',
        'auth.verify.confirm_msg':
            'Magpadala ng bagong verification link sa iyong nakarehistrong email address?',
        'auth.verify.confirm_btn': 'Ipadala Ulit',
        'auth.verify.signout_title': 'Mag-sign Out?',
        'auth.verify.signout_msg': 'Bumalik na ngayon sa screen ng pag-sign in?',

        // Password Strength Indicator
        'pw.heading': 'Lakas ng Password',
        'pw.rule.length': 'Hindi bababa sa 8 karakter',
        'pw.rule.upper': 'Hindi bababa sa 1 malaking letra (A–Z)',
        'pw.rule.lower': 'Hindi bababa sa 1 maliit na letra (a–z)',
        'pw.rule.number': 'Hindi bababa sa 1 numero (0–9)',
        'pw.rule.symbol': 'Hindi bababa sa 1 espesyal na karakter (!@#$%^&*)',
        'pw.level.empty': 'Maglagay ng password',
        'pw.level.weak': 'Mahinang Password',
        'pw.level.fair': 'Katamtamang Password',
        'pw.level.good': 'Maganda (Halos Matibay)',
        'pw.level.strong': 'Matibay na Password',
        'pw.match_yes': '✓ Magkatugma ang password',
        'pw.match_no': '✕ Hindi magkatugma ang password',

        // Error Page
        'error.403': 'Ipinagbabawal ang Access',
        'error.404': 'Hindi Nahanap ang Pahina',
        'error.429': 'Masyadong Maraming Request',
        'error.500': 'Error sa Server',
        'error.503': 'Hindi Magagamit ang Serbisyo',
        'error.fallback_title': 'Hindi Inaasahang Error',
        'error.fallback_msg': 'Pakisubukan muli o bumalik sa dashboard.',

        // Department Supply Portal
        'portal.header.title': 'Portal ng Office Supply ng Departamento',
        'portal.header.desc':
            'Tingnan ang mga available na office supply, magsumite ng request na may PIN ng departamento, o subaybayan ang status ng aprubasyon at pickup.',
        'portal.submitted.label': 'Matagumpay na Naisumite ang Requisition',
        'portal.submitted.note':
            'Itabi ang Reference Number na ito upang masubaybayan ang status ng aprubasyon at maipakita sa oras ng pickup.',
        'portal.tab.request': 'Mag-request ng Office Supplies',
        'portal.tab.track': 'Subaybayan ang Status ng Request',
        'portal.catalog.search_label': 'Maghanap ng Available na Office Supplies',
        'portal.catalog.search_placeholder': 'Mag-type ng pangalan ng supply o kategorya...',
        'portal.catalog.add': 'Idagdag',
        'portal.catalog.empty_filtered_title': 'Walang tugmang office supplies',
        'portal.catalog.empty_filtered_desc':
            'Subukan ang ibang pangalan ng item o kategorya, o burahin ang iyong search filter.',
        'portal.catalog.empty_title': 'Walang available na office supplies',
        'portal.catalog.empty_desc':
            'Wala pang aktibong office supplies na nakalista para sa requisition ng departamento.',
        'portal.catalog.clear_search': 'Burahin ang Hanap',
        'portal.catalog.item_label': 'mga supply',
        'portal.avail.available': 'Available',
        'portal.avail.limited': 'Limitado',
        'portal.avail.out_of_stock': 'Ubos na ang Stock',

        'portal.form.title': 'Form ng Request ng Departamento',
        'portal.form.dept': 'Departamento',
        'portal.form.dept_placeholder': 'Piliin ang iyong departamento...',
        'portal.form.dept_search': 'Maghanap ng departamento o code...',
        'portal.form.pin': 'Access PIN ng Departamento (6 na Numero)',
        'portal.form.requester': 'Iyong Buong Pangalan',
        'portal.form.requester_placeholder': 'hal., Maria Santos',
        'portal.form.purpose': 'Layunin / Puna',
        'portal.form.purpose_placeholder': 'hal., Pag-print ng pagsusulit sa kwarter',
        'portal.form.selected_items': 'Mga Napiling Item ({count})',
        'portal.form.basket_empty_title': 'Walang laman ang iyong request basket',
        'portal.form.basket_empty_desc':
            'Pindutin ang + Idagdag sa mga office supply sa katalogo upang buuin ang iyong requisition.',
        'portal.form.submit': 'Isumite ang Supply Request',
        'portal.form.submitting': 'Isinusumite ang Request...',
        'portal.form.confirm_title': 'Isumite ang Supply Request ng Departamento?',
        'portal.form.confirm_msg':
            'Ipapadala ang iyong kahilingan sa pila ng aprubasyon ng Operations Head.',
        'portal.form.confirm_btn': 'Isumite ang Request',
        'portal.form.confirm_items': '{lines} linya · {qty} kabuuang dami',

        'portal.tracker.label': 'Reference Number ng Requisition',
        'portal.tracker.placeholder': 'Ilagay ang Reference Number (hal., REQ-20261218-XXXXXX)',
        'portal.tracker.btn': 'Suriin ang Status',
        'portal.tracker.idle_title': 'Maglagay ng Reference Number upang masubaybayan',
        'portal.tracker.idle_desc':
            'I-paste ang REQ-... reference code na ibinigay pagkatapos magsumite upang makita ang status ng aprubasyon at pickup.',
        'portal.tracker.new_btn': 'Magsumite ng Bagong Request',
        'portal.tracker.not_found_title': 'Hindi nahanap ang requisition na "{ref}"',
        'portal.tracker.not_found_desc':
            'Pakisuri nang mabuti ang reference number o kumpirmahin ito sa Supply Office.',
        'portal.tracker.retry_btn': 'Sumubok ng Ibang Reference',
        'portal.tracker.requested_by': 'Hiniling ni',
        'portal.tracker.submitted': 'Isinumite:',
        'portal.tracker.reviewed': 'Sinuri:',
        'portal.tracker.pending': 'Nakabinbin',
        'portal.tracker.released': 'Inilabas:',
        'portal.tracker.head_remarks': 'Puna ng Head:',
        'portal.tracker.col_item': 'Supply Item',
        'portal.tracker.col_requested': 'Hiniling',
        'portal.tracker.col_approved': 'Aprubado',
        'portal.tracker.col_released': 'Inilabas',
        'portal.status.pending': 'Nakabinbin',
        'portal.status.approved': 'Aprubado',
        'portal.status.partially_approved': 'Bahagyang Aprubado',
        'portal.status.ready_for_pickup': 'Handa nang Kunin',
        'portal.status.released': 'Nailabas na',
        'portal.status.rejected': 'Tinanggihan',
    },
};
