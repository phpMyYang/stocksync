import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    CheckCircle2,
    HelpCircle,
    Lock,
    RotateCcw,
    Search,
    SearchX,
    ShieldCheck,
} from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import EmptyState from '../../components/ui/EmptyState';
import { HELP_CENTER_EN } from '../../lib/locales/helpCenterEn';
import { HELP_CENTER_FIL } from '../../lib/locales/helpCenterFil';
import { HELP_CENTER_STAFF_DOCS } from '../../lib/locales/helpCenterStaffDocs';
import { triggerInlineSync } from '../../hooks/use-navigation-loading';
import { usePreferences } from '../../contexts/PreferencesContext';

const TIP_KEYS = [
    'help.tip_1',
    'help.tip_2',
    'help.tip_3',
    'help.tip_4',
    'help.tip_5',
    'help.tip_6',
];

export default function HelpCenterIndex() {
    const { locale, t } = usePreferences();
    const [query, setQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const firstRender = useRef(true);
    const { auth } = usePage().props;
    const role = auth?.user?.role || 'staff';
    const perms = auth?.permissions || {};

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return undefined;
        }

        const timer = setTimeout(() => {
            setDebouncedQuery(query);
            triggerInlineSync('Syncing inventory data...', 320);
        }, 250);

        return () => clearTimeout(timer);
    }, [query]);

    const roleLabel = t(`role.${role}`) !== `role.${role}` ? t(`role.${role}`) : role;
    const localeDocs = locale === 'fil' ? HELP_CENTER_FIL : HELP_CENTER_EN;
    const staffDocs = HELP_CENTER_STAFF_DOCS[locale] || HELP_CENTER_STAFF_DOCS.en;
    const docs = role === 'staff' ? staffDocs : localeDocs[role] || staffDocs;

    const canAccessDoc = (doc) => {
        if (role !== 'staff' || !Array.isArray(doc.perms) || doc.perms.length === 0) {
            return true;
        }
        return doc.perms.some((key) => Boolean(perms[key]));
    };

    const filteredDocs = useMemo(() => {
        const q = debouncedQuery.trim().toLowerCase();
        if (!q) return docs;
        return docs.filter((item) =>
            `${item.title} ${item.summary} ${item.steps.join(' ')}`.toLowerCase().includes(q)
        );
    }, [docs, debouncedQuery]);

    const clearSearch = () => {
        setQuery('');
        setDebouncedQuery('');
        triggerInlineSync('Syncing inventory data...', 260);
    };

    return (
        <AppLayout title="Help Center & Documentation">
            <div className="space-y-6">
                <div className="ss-card p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 uppercase">
                            <BookOpen className="h-3.5 w-3.5" />
                            {t('help.badge', { role: roleLabel })}
                        </div>
                        <h2 className="text-base font-bold text-slate-900">
                            {t('help.hero_title')}
                        </h2>
                        <p className="text-xs text-slate-500">{t('help.hero_sub')}</p>
                    </div>

                    <div className="w-full sm:w-80">
                        <FieldLabel icon={Search}>{t('help.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t('help.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                </div>

                {role === 'staff' && (
                    <div className="ss-card p-5 space-y-3">
                        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                            <ShieldCheck className="h-4 w-4 text-emerald-600" />
                            {t('help.staff_perms_title')}
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                            {[
                                { label: t('head.staff.perm_pos'), on: perms.can_access_pos },
                                { label: t('staff.guide.stock_in'), on: perms.can_stock_in },
                                {
                                    label: t('head.staff.perm_dept_encode'),
                                    on: perms.can_encode_dept_requisitions,
                                },
                                {
                                    label: t('head.staff.perm_dept_release'),
                                    on: perms.can_release_dept_requisitions,
                                },
                                {
                                    label: t('head.staff.perm_free'),
                                    on: perms.can_release_free_supplies,
                                },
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
                                    {p.label}:{' '}
                                    {p.on
                                        ? t('staff.dash.badge_enabled')
                                        : t('staff.dash.badge_disabled')}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredDocs.map((doc) => {
                        const allowed = canAccessDoc(doc);
                        return (
                            <div
                                key={doc.title}
                                className="ss-card p-5 flex flex-col justify-between gap-4"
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

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                    {allowed ? (
                                        <Link
                                            href={doc.href}
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
                                        >
                                            {t('help.open_module')}
                                            <ArrowRight className="h-3.5 w-3.5" />
                                        </Link>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                            <Lock className="h-3.5 w-3.5" />
                                            {t('staff.dash.badge_disabled')}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {filteredDocs.length === 0 && (
                        <div className="lg:col-span-2 ss-card p-6">
                            <EmptyState
                                icon={SearchX}
                                tone="amber"
                                title={t('help.empty_title', { query: debouncedQuery })}
                                description={t('help.empty_desc')}
                                action={{
                                    label: t('portal.clear_search'),
                                    icon: RotateCcw,
                                    variant: 'outline',
                                    onClick: clearSearch,
                                }}
                            />
                        </div>
                    )}
                </div>

                <div className="ss-card p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <HelpCircle className="h-4 w-4 text-emerald-600" />
                        {t('help.tips_title')}
                    </div>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-600">
                        {TIP_KEYS.map((tipKey) => (
                            <li
                                key={tipKey}
                                className="rounded-xl bg-[#f4faf5]/70 border border-emerald-100 px-3.5 py-2.5"
                            >
                                {t(tipKey)}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </AppLayout>
    );
}
