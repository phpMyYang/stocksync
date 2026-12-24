import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Bell,
    BookOpen,
    CheckCircle2,
    Clock,
    KeyRound,
    LayoutDashboard,
    ListChecks,
    Lock,
    ShieldCheck,
    UserCog,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { CardHeader } from '../../components/ui/Card';
import { usePreferences } from '../../contexts/PreferencesContext';

const CHECKLIST = {
    en: [
        {
            phase: '1. Start of Duty',
            items: [
                'Review your unlocked modules below and check Notifications for any Head updates.',
                'If assigned to POS, open a shift and declare your exact Opening Cash Float first.',
            ],
        },
        {
            phase: '2. During Counter Operations',
            items: [
                'Use USB barcode scan or Category filter in POS; verify 80mm / 58mm thermal paper size before printing.',
                'Capture Dept PIN or Digital Signature for department releases, and Student/Guardian Signature for free kits.',
                'Encode supplier deliveries with DR # and optional Unit Cost; submit positive/negative audit variances for Head review.',
            ],
        },
        {
            phase: '3. End of Duty',
            items: [
                'Resolve any pending POS void requests first (shifts cannot close while voids are pending).',
                'Count actual drawer cash, close your POS shift for Head remittance verification, and sign out safely.',
            ],
        },
    ],
    fil: [
        {
            phase: '1. Simula ng Duty',
            items: [
                'Suriin ang iyong mga bukas na module sa ibaba at tingnan ang Notifications para sa mga abiso ng Head.',
                'Kung naka-assign sa POS, magbukas muna ng shift at ideklara ang eksaktong Panimulang Pera sa Drawer.',
            ],
        },
        {
            phase: '2. Habang Nasa Counter',
            items: [
                'Gamitin ang USB barcode scan o Kategorya sa POS; siguraduhing tama ang 80mm / 58mm thermal paper size bago mag-print.',
                'Kumuha ng Dept PIN o Digital Signature para sa department release, at pirma ng Estudyante/Magulang para sa libreng kit.',
                'Itala ang supplier delivery na may DR # at opsyonal na Unit Cost; isumite ang +/- audit variance sa Head.',
            ],
        },
        {
            phase: '3. Pagtatapos ng Duty',
            items: [
                'Tapusin muna ang anumang nakabinbing POS void request (hindi maisasara ang shift habang may pending void).',
                'Bilangin ang aktwal na pera sa drawer, isara ang POS shift para sa remittance ng Head, at mag-sign out nang maayos.',
            ],
        },
    ],
};

export default function QuickGuide() {
    const { auth } = usePage().props;
    const { locale, t } = usePreferences();
    const perms = auth?.permissions || {};
    const isFil = locale === 'fil';

    const counterModules = [
        { key: 'staff.guide.pos', href: '/staff/pos', enabled: Boolean(perms.can_access_pos) },
        {
            key: 'staff.guide.free_kits',
            href: '/staff/free-supplies',
            enabled: Boolean(perms.can_release_free_supplies),
        },
        {
            key: 'staff.guide.req_release',
            href: '/staff/requisitions',
            enabled: Boolean(perms.can_release_dept_requisitions),
        },
        {
            key: 'staff.guide.req_encode',
            href: '/staff/requisitions',
            enabled: Boolean(perms.can_encode_dept_requisitions),
        },
        {
            key: 'staff.guide.stock_in',
            href: '/staff/stock-in',
            enabled: Boolean(perms.can_stock_in),
        },
    ];

    const alwaysAvailable = [
        { label: t('nav.staff.dashboard'), href: '/staff/dashboard', icon: LayoutDashboard },
        { label: t('nav.staff.shifts'), href: '/staff/shifts', icon: Clock },
        { label: isFil ? 'Mga Abiso' : 'Notifications', href: '/notifications', icon: Bell },
        { label: t('menu.profile'), href: '/settings/profile', icon: UserCog },
        { label: t('menu.password'), href: '/settings/password', icon: KeyRound },
        { label: t('menu.help'), href: '/help-center', icon: BookOpen },
    ];

    const checklist = CHECKLIST[isFil ? 'fil' : 'en'];

    return (
        <AppLayout title="Staff Quick Guide">
            <div className="space-y-6">
                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ShieldCheck}
                        title={t('staff.guide.title')}
                        subtitle={t('staff.guide.sub')}
                        tone="emerald"
                        action={
                            <Link
                                href="/help-center"
                                className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <BookOpen className="h-3.5 w-3.5" />
                                {t('menu.help')}
                            </Link>
                        }
                    />
                    <div className="ss-card-body space-y-4">
                        <p className="text-sm text-slate-600">{t('staff.guide.intro')}</p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {counterModules.map((item) =>
                                item.enabled ? (
                                    <Link
                                        key={item.key}
                                        href={item.href}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-[#f4faf5]/70 hover:border-emerald-400 hover:bg-emerald-50/70 px-4 py-3 text-sm transition"
                                    >
                                        <span className="font-semibold text-slate-800 inline-flex items-center gap-2 min-w-0">
                                            <span className="truncate">{t(item.key)}</span>
                                            <ArrowRight className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                        </span>
                                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                                            {t('staff.dash.badge_enabled')}
                                        </span>
                                    </Link>
                                ) : (
                                    <div
                                        key={item.key}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-sm opacity-80"
                                    >
                                        <span className="font-semibold text-slate-500 inline-flex items-center gap-2 min-w-0">
                                            <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                            <span className="truncate">{t(item.key)}</span>
                                        </span>
                                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-600 shrink-0">
                                            {t('staff.dash.badge_disabled')}
                                        </span>
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={ListChecks}
                        title={
                            isFil
                                ? 'Mabilisang Checklist sa Counter'
                                : 'Daily Counter Operations Checklist'
                        }
                        subtitle={
                            isFil
                                ? 'Maikling gabay mula pagbukas hanggang pagsara ng iyong duty'
                                : 'Quick workflow reference from shift start to end-of-day handover'
                        }
                        tone="blue"
                    />
                    <div className="ss-card-body space-y-4">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            {checklist.map((section) => (
                                <div
                                    key={section.phase}
                                    className="rounded-xl border border-emerald-100 bg-[#f4faf5]/60 p-4 space-y-2.5"
                                >
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                                        {section.phase}
                                    </h3>
                                    <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                                        {section.items.map((line) => (
                                            <li key={line} className="flex items-start gap-2">
                                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                                <span>{line}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>

                        <div className="pt-3 border-t border-emerald-100">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                                {isFil
                                    ? 'Laging Bukas na mga Pahina ng Kawani'
                                    : 'Always-Available Staff Tools'}
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                {alwaysAvailable.map(({ label, href, icon: Icon }) => (
                                    <Link
                                        key={href}
                                        href={href}
                                        className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white hover:border-emerald-300 hover:bg-emerald-50/50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition"
                                    >
                                        <Icon className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                        <span className="truncate">{label}</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
