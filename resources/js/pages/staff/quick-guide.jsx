import { usePage } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { CardHeader } from '../../components/ui/Card';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function QuickGuide() {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const perms = auth?.permissions || {};

    const items = [
        { key: 'staff.guide.pos', enabled: Boolean(perms.can_access_pos) },
        { key: 'staff.guide.free_kits', enabled: Boolean(perms.can_release_free_supplies) },
        { key: 'staff.guide.req_release', enabled: Boolean(perms.can_release_dept_requisitions) },
        { key: 'staff.guide.req_encode', enabled: Boolean(perms.can_encode_dept_requisitions) },
        { key: 'staff.guide.stock_in', enabled: Boolean(perms.can_stock_in) },
    ];

    return (
        <AppLayout title="Staff Quick Guide">
            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={ShieldCheck}
                    title={t('staff.guide.title')}
                    subtitle={t('staff.guide.sub')}
                    tone="emerald"
                />
                <div className="ss-card-body space-y-4">
                    <p className="text-sm text-slate-600">{t('staff.guide.intro')}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {items.map((item) => (
                            <div
                                key={item.key}
                                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-[#f4faf5]/50 px-4 py-3 text-sm"
                            >
                                <span className="font-semibold text-slate-800">{t(item.key)}</span>
                                <span
                                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                                        item.enabled
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : 'bg-slate-200 text-slate-600'
                                    }`}
                                >
                                    {item.enabled
                                        ? t('staff.dash.badge_enabled')
                                        : t('staff.dash.badge_disabled')}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
