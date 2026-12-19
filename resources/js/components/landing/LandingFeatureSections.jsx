import {
    BarChart3,
    Box,
    Building2,
    FileSpreadsheet,
    GraduationCap,
    KeyRound,
    Layers,
    ShieldCheck,
    ShoppingCart,
    Users,
} from 'lucide-react';

const MODULES = [
    {
        icon: ShoppingCart,
        title: 'School Supplies POS & Remittance',
        description:
            'Fast barcode/SKU checkout, shift opening float & expected drawer tracking, printable receipts, and rate-limited Head Override PIN voiding.',
    },
    {
        icon: Box,
        title: 'Master Catalog & Digital Stock Card',
        description:
            'Every stock-in, sale, adjustment, and release writes atomically to a concurrency-safe ledger with printable Code128B barcode sheets.',
    },
    {
        icon: Building2,
        title: 'PIN-Protected Department Portal',
        description:
            'Offices submit supply requests using a 6-digit Department PIN—no user accounts needed—with live Reference # tracking and signature-verified pickup.',
    },
    {
        icon: GraduationCap,
        title: 'Free Student Kits & Double-Claim Lock',
        description:
            'Import students via queued CSV with duplicate detection, track completion per grade/section, and prevent duplicate kit claims automatically.',
    },
    {
        icon: BarChart3,
        title: 'Executive Dashboards & Live Monitor',
        description:
            'Real-time Reverb alerts for low stock, pending approvals, closed shifts, and live counter activity across the entire campus.',
    },
    {
        icon: FileSpreadsheet,
        title: 'School-Branded Reports & CSV Exports',
        description:
            'Generate printable A4 reports and instant CSV downloads for POS sales, inventory valuation, stock ledger, requisitions, and free supply campaigns.',
    },
];

const WORKFLOW_STEPS = [
    {
        step: '01',
        title: 'Receive & Classify Stock',
        detail: 'Tag items cleanly into School Supplies for Sale, Office Supplies, or Free Student Kits with automated SKU/barcode generation.',
    },
    {
        step: '02',
        title: 'Sell, Approve & Release',
        detail: 'Process counter sales on POS, review PIN-submitted department requests, and release student kits with real-time stock deductions.',
    },
    {
        step: '03',
        title: 'Reconcile & Audit Live',
        detail: 'Verify end-of-shift cash declarations, monitor staff operations in real time, and back up the database with SHA-256 integrity checks.',
    },
];

const ROLES = [
    {
        icon: ShieldCheck,
        role: 'System Admin',
        accent: 'border-slate-200 bg-slate-50/70',
        pill: 'bg-slate-900 text-white',
        points: [
            'System health, school year rollover & branding',
            'SHA-256 database backups & one-click restore',
            'Immutable audit logs, Recycle Bin & maintenance mode',
        ],
    },
    {
        icon: Layers,
        role: 'Operations Head',
        accent: 'border-emerald-200 bg-emerald-50/40',
        pill: 'bg-emerald-600 text-white',
        points: [
            'Master catalog, stock adjustments & POS shift verification',
            'Department PIN management & requisition approvals',
            'Live Staff Permission Matrix, analytics & reports',
        ],
    },
    {
        icon: Users,
        role: 'Counter Staff',
        accent: 'border-teal-200 bg-teal-50/40',
        pill: 'bg-teal-700 text-white',
        points: [
            'Dynamic workspace controlled live by Head permissions',
            'POS counter, stock-in receiving & shift transaction logs',
            'Verified department releasing & student kit claims',
        ],
    },
    {
        icon: KeyRound,
        role: 'Department Reps',
        accent: 'border-amber-200 bg-amber-50/40',
        pill: 'bg-amber-600 text-white',
        points: [
            'Zero account setup — access via 6-digit Department PIN',
            'Browse active office supplies with clear availability tags',
            'Track approval & pickup readiness using Reference #',
        ],
    },
];

export default function LandingFeatureSections() {
    return (
        <>
            <section
                id="modules"
                className="scroll-mt-16 py-12 sm:py-16 bg-white border-y border-emerald-100"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                            Core Modules
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                            Built for real campus supply operations
                        </h2>
                        <p className="text-sm text-slate-600 mt-2">
                            One unified platform covering paid school supplies, internal office
                            requisitions, and free student kit distributions.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {MODULES.map((mod) => {
                            const Icon = mod.icon;
                            return (
                                <div
                                    key={mod.title}
                                    className="rounded-2xl border border-emerald-100 bg-[#f4faf5]/40 hover:bg-white hover:border-emerald-300 hover:shadow-sm p-5 transition"
                                >
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 mb-4">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <h3 className="text-base font-bold text-slate-900">
                                        {mod.title}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1.5">
                                        {mod.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section id="workflow" className="scroll-mt-16 py-12 sm:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                            How It Works
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                            From delivery receipt to verified release
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {WORKFLOW_STEPS.map((item) => (
                            <div
                                key={item.step}
                                className="rounded-2xl bg-white border border-emerald-100 p-6 shadow-2xs"
                            >
                                <span className="inline-block font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-600 text-white">
                                    STEP {item.step}
                                </span>
                                <h3 className="text-base font-bold text-slate-900 mt-4">
                                    {item.title}
                                </h3>
                                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                                    {item.detail}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section
                id="roles"
                className="scroll-mt-16 py-12 sm:py-16 bg-white border-t border-emerald-100"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                            Strict Role Separation
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                            Clear boundaries for every user
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {ROLES.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.role}
                                    className={`rounded-2xl border p-5 space-y-3 ${item.accent}`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${item.pill}`}
                                        >
                                            {item.role}
                                        </span>
                                        <Icon className="h-4 w-4 text-slate-600" />
                                    </div>
                                    <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                                        {item.points.map((pt) => (
                                            <li key={pt} className="flex items-start gap-2">
                                                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                                                <span>{pt}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>
        </>
    );
}
