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
import { usePreferences } from '../../contexts/PreferencesContext';

const MODULES = [
    {
        icon: ShoppingCart,
        titleKey: 'landing.modules.m1_title',
        descKey: 'landing.modules.m1_desc',
    },
    { icon: Box, titleKey: 'landing.modules.m2_title', descKey: 'landing.modules.m2_desc' },
    { icon: Building2, titleKey: 'landing.modules.m3_title', descKey: 'landing.modules.m3_desc' },
    {
        icon: GraduationCap,
        titleKey: 'landing.modules.m4_title',
        descKey: 'landing.modules.m4_desc',
    },
    { icon: BarChart3, titleKey: 'landing.modules.m5_title', descKey: 'landing.modules.m5_desc' },
    {
        icon: FileSpreadsheet,
        titleKey: 'landing.modules.m6_title',
        descKey: 'landing.modules.m6_desc',
    },
];

const WORKFLOW_STEPS = [
    { step: '01', titleKey: 'landing.workflow.s1_title', detailKey: 'landing.workflow.s1_detail' },
    { step: '02', titleKey: 'landing.workflow.s2_title', detailKey: 'landing.workflow.s2_detail' },
    { step: '03', titleKey: 'landing.workflow.s3_title', detailKey: 'landing.workflow.s3_detail' },
];

const ROLES = [
    {
        icon: ShieldCheck,
        roleKey: 'landing.roles.r1',
        accent: 'border-slate-200 bg-slate-50/70',
        pill: 'bg-slate-900 text-white',
        pointKeys: ['landing.roles.r1_p1', 'landing.roles.r1_p2', 'landing.roles.r1_p3'],
    },
    {
        icon: Layers,
        roleKey: 'landing.roles.r2',
        accent: 'border-emerald-200 bg-emerald-50/40',
        pill: 'bg-emerald-600 text-white',
        pointKeys: ['landing.roles.r2_p1', 'landing.roles.r2_p2', 'landing.roles.r2_p3'],
    },
    {
        icon: Users,
        roleKey: 'landing.roles.r3',
        accent: 'border-teal-200 bg-teal-50/40',
        pill: 'bg-teal-700 text-white',
        pointKeys: ['landing.roles.r3_p1', 'landing.roles.r3_p2', 'landing.roles.r3_p3'],
    },
    {
        icon: KeyRound,
        roleKey: 'landing.roles.r4',
        accent: 'border-amber-200 bg-amber-50/40',
        pill: 'bg-amber-600 text-white',
        pointKeys: ['landing.roles.r4_p1', 'landing.roles.r4_p2', 'landing.roles.r4_p3'],
    },
];

export default function LandingFeatureSections() {
    const { t } = usePreferences();

    return (
        <>
            <section
                id="modules"
                className="scroll-mt-16 py-12 sm:py-16 bg-white border-y border-emerald-100"
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6">
                    <div className="max-w-2xl mb-10">
                        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                            {t('landing.modules.eyebrow')}
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                            {t('landing.modules.title')}
                        </h2>
                        <p className="text-sm text-slate-600 mt-2">
                            {t('landing.modules.subtitle')}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {MODULES.map((mod) => {
                            const Icon = mod.icon;
                            return (
                                <div
                                    key={mod.titleKey}
                                    className="rounded-2xl border border-emerald-100 bg-[#f4faf5]/40 hover:bg-white hover:border-emerald-300 hover:shadow-sm p-5 transition"
                                >
                                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 mb-4">
                                        <Icon className="h-5 w-5" />
                                    </span>
                                    <h3 className="text-base font-bold text-slate-900">
                                        {t(mod.titleKey)}
                                    </h3>
                                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1.5">
                                        {t(mod.descKey)}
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
                            {t('landing.workflow.eyebrow')}
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                            {t('landing.workflow.title')}
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {WORKFLOW_STEPS.map((item) => (
                            <div
                                key={item.step}
                                className="rounded-2xl bg-white border border-emerald-100 p-6 shadow-2xs"
                            >
                                <span className="inline-block font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-600 text-white">
                                    {t('landing.workflow.step')} {item.step}
                                </span>
                                <h3 className="text-base font-bold text-slate-900 mt-4">
                                    {t(item.titleKey)}
                                </h3>
                                <p className="text-sm text-slate-600 leading-relaxed mt-2">
                                    {t(item.detailKey)}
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
                            {t('landing.roles.eyebrow')}
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mt-1">
                            {t('landing.roles.title')}
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {ROLES.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.roleKey}
                                    className={`rounded-2xl border p-5 space-y-3 ${item.accent}`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span
                                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${item.pill}`}
                                        >
                                            {t(item.roleKey)}
                                        </span>
                                        <Icon className="h-4 w-4 text-slate-600" />
                                    </div>
                                    <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                                        {item.pointKeys.map((ptKey) => (
                                            <li key={ptKey} className="flex items-start gap-2">
                                                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" />
                                                <span>{t(ptKey)}</span>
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
