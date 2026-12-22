import {
    Barcode,
    BellRing,
    CheckCircle2,
    ClipboardCheck,
    GraduationCap,
    ShieldCheck,
    ShoppingCart,
} from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

const PREVIEW_CARDS = [
    {
        icon: ShoppingCart,
        titleKey: 'landing.preview.c1_title',
        metaKey: 'landing.preview.c1_meta',
        badgeKey: 'landing.preview.c1_badge',
        badgeClass: 'bg-emerald-100 text-emerald-800',
    },
    {
        icon: ClipboardCheck,
        titleKey: 'landing.preview.c2_title',
        metaKey: 'landing.preview.c2_meta',
        badgeKey: 'landing.preview.c2_badge',
        badgeClass: 'bg-blue-100 text-blue-800',
    },
    {
        icon: GraduationCap,
        titleKey: 'landing.preview.c3_title',
        metaKey: 'landing.preview.c3_meta',
        badgeKey: 'landing.preview.c3_badge',
        badgeClass: 'bg-amber-100 text-amber-800',
    },
    {
        icon: Barcode,
        titleKey: 'landing.preview.c4_title',
        metaKey: 'landing.preview.c4_meta',
        badgeKey: 'landing.preview.c4_badge',
        badgeClass: 'bg-teal-100 text-teal-800',
    },
];

export default function LandingHeroPreview({ schoolName }) {
    const { t } = usePreferences();

    return (
        <div className="relative">
            <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-emerald-200/60 via-emerald-100/30 to-teal-100/50 blur-xl" />

            <div className="relative rounded-2xl bg-white border border-emerald-200/80 shadow-lg overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0" />
                        <span className="text-xs font-semibold tracking-wide truncate">
                            {schoolName}
                        </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 shrink-0">
                        <BellRing className="h-3 w-3" />
                        {t('landing.preview.live_ws')}
                    </span>
                </div>

                <div className="p-5 space-y-3 bg-gradient-to-b from-white to-[#f4faf5]/60">
                    {PREVIEW_CARDS.map((card) => {
                        const Icon = card.icon;
                        return (
                            <div
                                key={card.titleKey}
                                className="rounded-xl bg-white border border-emerald-100 p-3.5 flex items-start justify-between gap-3 shadow-2xs"
                            >
                                <div className="flex items-start gap-3 min-w-0">
                                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 shrink-0">
                                        <Icon className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-slate-900 truncate">
                                            {t(card.titleKey)}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {t(card.metaKey)}
                                        </p>
                                    </div>
                                </div>
                                <span
                                    className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0 ${card.badgeClass}`}
                                >
                                    {t(card.badgeKey)}
                                </span>
                            </div>
                        );
                    })}

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 border-t border-emerald-100">
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                            {t('landing.preview.security')}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            {t('landing.preview.version')}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
