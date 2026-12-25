export const LEGAL_POLICY_VERSION = '2.2';
export const LEGAL_CONSENT_STORAGE_KEY = `stocksync_legal_consent_v${LEGAL_POLICY_VERSION}`;
export const OPEN_LEGAL_MODAL_EVENT = 'stocksync:open-legal-modal';

export function openLegalModal(tab = 'terms') {
    window.dispatchEvent(new CustomEvent(OPEN_LEGAL_MODAL_EVENT, { detail: { tab } }));
}

export function getLegalDocuments(schoolName = 'StockSync Academy') {
    return {
        terms: {
            label: 'Terms & Conditions',
            summary: `Acceptable use, role accountability, and operational rules for ${schoolName}'s StockSync platform.`,
            sections: [
                {
                    heading: '1. Authorized Campus Use',
                    body: `StockSync is an official school inventory, point-of-sale (POS), department requisition, and student supply releasing platform operated for ${schoolName}. Access is restricted to authorized System Administrators, Operations Heads, Counter Staff, and verified Department Representatives.`,
                },
                {
                    heading: '2. Credential & PIN Accountability',
                    body: 'Users are responsible for keeping login credentials, Head Override PINs, and 6-digit Department Access PINs strictly confidential. All transactions executed under a user account or department PIN are logged and attributed to that authorized entity.',
                },
                {
                    heading: '3. Inventory, POS & Releasing Integrity',
                    body: 'Every POS sale, void request, shift cash declaration, stock adjustment, department issuance, and student free-kit claim must reflect actual physical stock and cash movements. Intentional manipulation, duplicate claims, or unauthorized voids are subject to school administrative review.',
                },
                {
                    heading: '4. Audit Trail & System Maintenance',
                    body: 'Operational actions are recorded in an immutable audit trail for transparency and security. Scheduled maintenance windows may temporarily restrict non-admin access while database backups or system updates are performed.',
                },
            ],
        },
        privacy: {
            label: 'Privacy Policy',
            summary: `How ${schoolName} collects, protects, and retains operational and student records under the Philippine Data Privacy Act of 2012 (RA 10173).`,
            sections: [
                {
                    heading: '1. Information We Collect',
                    body: 'StockSync processes only operational data necessary for school supply management: staff/admin account details (name, email, contact number, role, and profile avatar), student masterlist records (Student Number, LRN, full name, grade level, section, and strand) for free supply kit eligibility, department requester names and digital pickup/claim signatures for both department requisitions and student kits, and security metadata (IP address and browser agent) for audit logs.',
                },
                {
                    heading: '2. Purpose & Strict Limitation',
                    body: 'Collected data is used exclusively to verify identity, prevent duplicate student supply claims, track inventory movements, generate official school reports, and maintain accountability. Data is never sold or shared with external marketing entities.',
                },
                {
                    heading: '3. Data Protection & Security Controls',
                    body: 'Passwords and PINs are protected using strong cryptographic hashing (Argon2id / bcrypt). Access is isolated via strict Role-Based Access Control (RBAC), dynamic Staff Permission Matrices, private authenticated storage for digital signatures and avatars, and SHA-256 verified database backups.',
                },
                {
                    heading: '4. Retention & Data Subject Rights',
                    body: 'Records are retained in accordance with school-year archiving policies and applicable educational record standards. Authorized individuals may coordinate with the school System Administrator or Data Protection Officer to request correction of inaccurate student or staff records.',
                },
            ],
        },
        cookies: {
            label: 'Cookies Policy',
            summary:
                'StockSync uses strictly necessary cookies and local browser storage to keep your session secure—never third-party ad trackers.',
            sections: [
                {
                    heading: '1. Strictly Necessary Session Cookies',
                    body: 'We use essential HTTP cookies (such as the Laravel session cookie and XSRF-TOKEN) to keep authenticated users signed in, protect forms against Cross-Site Request Forgery (CSRF), and authorize private real-time WebSocket channels.',
                },
                {
                    heading: '2. Security & Bot Protection',
                    body: 'When enabled by the administrator, Cloudflare Turnstile may set minimal technical tokens on login and public department requisition forms strictly to block automated abuse and brute-force attempts.',
                },
                {
                    heading: '3. Local Browser Storage (Consent Preference)',
                    body: 'Your acceptance of these policies is stored locally in your browser (localStorage) so this notice does not repeatedly interrupt your workflow on the same device unless the policy version is updated.',
                },
                {
                    heading: '4. Zero Advertising or Cross-Site Tracking',
                    body: 'StockSync does not use marketing pixels, behavioral profiling, or third-party advertising cookies. Disabling essential cookies in your browser settings may prevent sign-in and form submissions from functioning properly.',
                },
            ],
        },
    };
}
