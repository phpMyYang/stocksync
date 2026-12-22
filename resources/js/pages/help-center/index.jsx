import { useMemo, useState } from 'react';
import EmptyState from '../../components/ui/EmptyState';
import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    HelpCircle,
    RotateCcw,
    Search,
    SearchX,
    ShieldCheck,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';

const ROLE_DOCS = {
    admin: [
        {
            title: 'System Health & Maintenance Mode',
            href: '/admin/dashboard',
            summary:
                'Monitor MariaDB connection, disk usage, active sessions, and queue health. Toggle Maintenance Mode during upgrades while retaining Admin bypass.',
            steps: [
                'Review MariaDB, storage, and failed jobs metrics on System Health.',
                'Enable Maintenance Mode with a custom notice before running restores or migrations.',
            ],
        },
        {
            title: 'Core Account Governance (Admin & Head)',
            href: '/admin/accounts',
            summary:
                'Create Operations Head and System Admin accounts, rotate passwords, deactivate users, or send inactive accounts to the Recycle Bin.',
            steps: [
                'Assign a 6-digit Override PIN when provisioning an Operations Head.',
                'Deactivated accounts are automatically blocked from signing in.',
            ],
        },
        {
            title: 'Branding, Security & School Year Rollover',
            href: '/admin/settings',
            summary:
                'Upload the school logo, configure receipt headers/footers, set Portal PIN lockout rules, and manage active/archived School Years.',
            steps: [
                'Create the next School Year before activating and archiving the previous term.',
                'All POS shifts, requisitions, and student rosters follow the active School Year.',
            ],
        },
        {
            title: 'Audit Trail, SHA-256 Backups & Recycle Bin',
            href: '/admin/backups',
            summary:
                'Inspect immutable activity logs, create checksum-verified MariaDB snapshots, and restore or purge soft-deleted records.',
            steps: [
                'Always generate a fresh backup before restoring an older snapshot.',
                'Type RESTORE to confirm database overwrite.',
            ],
        },
    ],
    head: [
        {
            title: 'Master Catalog, Categories, Suppliers & Barcodes',
            href: '/head/inventory/products',
            summary:
                'Manage sale items, office supplies, and free student kit items with auto-generated barcodes and printable sticker sheets.',
            steps: [
                'Classify each product accurately (School Supply Sale, Office Supply, or Free Student Kit).',
                'Use Barcode Labels to print batch sticker sheets for scanner checkout.',
            ],
        },
        {
            title: 'Stock Card Ledger & Adjustment Approvals',
            href: '/head/inventory/ledger',
            summary:
                'Record incoming supplier deliveries and review staff-submitted damage, loss, or audit variance adjustments.',
            steps: [
                'Every movement automatically tracks Balance Before → Balance After.',
                'Negative stock deductions are blocked by the Stock Ledger service.',
            ],
        },
        {
            title: 'POS Oversight, Override PIN & Cash Remittance',
            href: '/head/pos',
            summary:
                'Configure your 6-digit Override PIN, approve or reject POS void requests, and verify closed cashier shift remittances.',
            steps: [
                'Update your 6-digit Head Override PIN under POS & Remittance.',
                'Review declared cash vs. expected cash before verifying closed shifts.',
            ],
        },
        {
            title: 'Departments, Requisitions, Students & Free Kits',
            href: '/head/requisitions',
            summary:
                'Issue rotating 6-digit Department Portal PINs, approve supply requests, bulk-import student CSV rosters, and track free supply campaigns.',
            steps: [
                'Rotate or unlock Department PINs anytime from the Departments module.',
                'Grant granular Staff permissions in Staff & Permissions.',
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

const GENERAL_TIPS = [
    'Fields marked with a red asterisk (*) are required before submitting.',
    'Live character counters (x/x) show how close you are to each field limit.',
    'Use the floating << / >> button on the upper-right edge of the sidebar to collapse or expand navigation.',
    'Export CSV or use Print / Save PDF on supported reports, receipts, and issuance slips.',
];

export default function HelpCenterIndex() {
    const [query, setQuery] = useState('');
    const { auth } = usePage().props;
    const role = auth?.user?.role || 'staff';
    const perms = auth?.permissions || {};
    const docs = ROLE_DOCS[role] || ROLE_DOCS.staff;

    const filteredDocs = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return docs;
        return docs.filter((item) =>
            `${item.title} ${item.summary} ${item.steps.join(' ')}`.toLowerCase().includes(q)
        );
    }, [docs, query]);

    return (
        <AppLayout title="Help Center & Documentation">
            <div className="space-y-6">
                <div className="rounded-2xl bg-white border border-emerald-100 p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 uppercase">
                            <BookOpen className="h-3.5 w-3.5" />
                            {role} Workspace Guide
                        </div>
                        <h2 className="text-base font-bold text-slate-900">
                            Operational Documentation &amp; Quick Workflows
                        </h2>
                        <p className="text-xs text-slate-500">
                            Browse step-by-step instructions tailored to your assigned role and
                            modules.
                        </p>
                    </div>

                    <div className="w-full sm:w-72">
                        <FieldLabel icon={Search}>Search Documentation</FieldLabel>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search topic, POS, PIN, backup..."
                            className="ss-input"
                        />
                    </div>
                </div>

                {role === 'staff' && (
                    <div className="rounded-2xl bg-white border border-emerald-100 p-5 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <ShieldCheck className="h-4 w-4 text-emerald-600" />
                            Your Active Staff Module Permissions
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                            {[
                                { label: 'POS Counter', on: perms.can_access_pos },
                                { label: 'Stock-In Receiving', on: perms.can_stock_in },
                                { label: 'Dept Encode', on: perms.can_encode_dept_requisitions },
                                { label: 'Dept Release', on: perms.can_release_dept_requisitions },
                                { label: 'Free Kit Release', on: perms.can_release_free_supplies },
                            ].map((p) => (
                                <span
                                    key={p.label}
                                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                                        p.on
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-slate-100 text-slate-500'
                                    }`}
                                >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {p.label}: {p.on ? 'Enabled' : 'Disabled'}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredDocs.map((doc) => (
                        <div
                            key={doc.title}
                            className="rounded-2xl bg-white border border-emerald-100 p-5 flex flex-col justify-between gap-4"
                        >
                            <div className="space-y-2.5">
                                <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                    {doc.title}
                                </h3>
                                <p className="text-xs text-slate-600 leading-relaxed">
                                    {doc.summary}
                                </p>
                                <ul className="space-y-1.5 pt-1 text-xs text-slate-700">
                                    {doc.steps.map((step) => (
                                        <li key={step} className="flex items-start gap-2">
                                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                            <span>{step}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="pt-2 border-t border-slate-100">
                                <Link
                                    href={doc.href}
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                                >
                                    Open Module
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    ))}

                    {filteredDocs.length === 0 && (
                        <div className="lg:col-span-2 ss-card p-6">
                            <EmptyState
                                icon={SearchX}
                                tone="amber"
                                title={`No documentation matches "${query}"`}
                                description="Try a broader keyword like POS, barcode, requisition, backup, or clear the search filter."
                                action={{
                                    label: 'Clear Search',
                                    icon: RotateCcw,
                                    variant: 'outline',
                                    onClick: () => setQuery(''),
                                }}
                            />
                        </div>
                    )}
                </div>

                <div className="rounded-2xl bg-white border border-emerald-100 p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <HelpCircle className="h-4 w-4 text-emerald-600" />
                        Interface &amp; Productivity Tips
                    </div>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600">
                        {GENERAL_TIPS.map((tip) => (
                            <li
                                key={tip}
                                className="rounded-xl bg-[#f4faf5]/70 border border-emerald-100 px-3.5 py-2.5"
                            >
                                {tip}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </AppLayout>
    );
}
