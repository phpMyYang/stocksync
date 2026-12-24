import { Link, usePage } from '@inertiajs/react';
import { ArrowRight, BookOpen, Lock, ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { CardHeader } from '../../components/ui/Card';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function QuickGuide() {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const perms = auth?.permissions || {};

    const items = [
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

    return (
        <AppLayout title="Staff Quick Guide">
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {items.map((item) =>
                            item.enabled ? (
                                <Link
                                    key={item.key}
                                    href={item.href}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-[#f4faf5]/70 hover:border-emerald-400 hover:bg-emerald-50/70 px-4 py-3 text-sm transition"
                                >
                                    <span className="font-semibold text-slate-800 inline-flex items-center gap-2">
                                        {t(item.key)}
                                        <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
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
                                    <span className="font-semibold text-slate-500 inline-flex items-center gap-2">
                                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                                        {t(item.key)}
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
        </AppLayout>
    );
}
