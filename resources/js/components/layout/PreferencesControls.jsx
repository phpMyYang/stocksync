import { useEffect, useRef, useState } from 'react';
import { Check, Languages, Monitor, Moon, Sun } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';
import { LOCALE_OPTIONS, THEME_OPTIONS } from '../../lib/i18n';

const THEME_ICONS = {
    light: Sun,
    dark: Moon,
    system: Monitor,
};

export default function PreferencesControls({
    align = 'right',
    compact = false,
    showLanguageLabel = true,
    className = '',
}) {
    const [openMenu, setOpenMenu] = useState(null);
    const controlsRef = useRef(null);
    const { theme, resolvedTheme, setTheme, locale, setLocale, t } = usePreferences();

    useEffect(() => {
        if (!openMenu) return undefined;
        const onPointerDown = (e) => {
            if (!controlsRef.current?.contains(e.target)) {
                setOpenMenu(null);
            }
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpenMenu(null);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [openMenu]);

    const ActiveThemeIcon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
    const activeLocaleMeta =
        LOCALE_OPTIONS.find((item) => item.value === locale) || LOCALE_OPTIONS[0];
    const menuPosition = align === 'left' ? 'left-0' : 'right-0';
    const btnHeight = compact ? 'h-8' : 'h-9';
    const themeBtnSize = compact ? 'h-8 w-8' : 'h-9 w-9';

    return (
        <div ref={controlsRef} className={`flex items-center gap-2 shrink-0 ${className}`}>
            {/* Language Switcher */}
            <div className="relative">
                <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={openMenu === 'language'}
                    title={t('navbar.language_title')}
                    aria-label={t('navbar.language_title')}
                    onClick={() => setOpenMenu((prev) => (prev === 'language' ? null : 'language'))}
                    className={`inline-flex ${btnHeight} items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition cursor-pointer ${
                        openMenu === 'language'
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200/60'
                            : 'border-emerald-200/80 bg-[#f6fbf7] text-slate-700 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                >
                    <Languages className="h-4 w-4 text-emerald-600 shrink-0" />
                    {showLanguageLabel && (
                        <span className="hidden sm:inline text-[11px] font-mono">
                            {activeLocaleMeta.short}
                        </span>
                    )}
                </button>

                {openMenu === 'language' && (
                    <div
                        role="menu"
                        className={`absolute ${menuPosition} mt-2 w-48 rounded-2xl border border-emerald-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-50`}
                    >
                        <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {t('navbar.language_heading')}
                        </p>
                        {LOCALE_OPTIONS.map((opt) => {
                            const active = locale === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={active}
                                    onClick={() => {
                                        setLocale(opt.value);
                                        setOpenMenu(null);
                                    }}
                                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                                        active
                                            ? 'bg-emerald-50 text-emerald-800'
                                            : 'text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <span className="flex items-center gap-2 min-w-0">
                                        <span className="inline-flex h-6 w-7 items-center justify-center rounded-md border border-slate-200 bg-white font-mono text-[10px] font-bold text-slate-600 shrink-0">
                                            {opt.short}
                                        </span>
                                        <span className="truncate">{opt.label}</span>
                                    </span>
                                    {active && (
                                        <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Theme Switcher */}
            <div className="relative">
                <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={openMenu === 'theme'}
                    title={t('navbar.theme_title')}
                    aria-label={t('navbar.theme_title')}
                    onClick={() => setOpenMenu((prev) => (prev === 'theme' ? null : 'theme'))}
                    className={`inline-flex ${themeBtnSize} items-center justify-center rounded-xl border transition cursor-pointer ${
                        openMenu === 'theme'
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200/60'
                            : 'border-emerald-200/80 bg-[#f6fbf7] text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300'
                    }`}
                >
                    <ActiveThemeIcon className="h-4 w-4" />
                </button>

                {openMenu === 'theme' && (
                    <div
                        role="menu"
                        className={`absolute ${menuPosition} mt-2 w-44 rounded-2xl border border-emerald-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-50`}
                    >
                        <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {t('navbar.theme_heading')}
                        </p>
                        {THEME_OPTIONS.map((opt) => {
                            const Icon = THEME_ICONS[opt.value] || Sun;
                            const active = theme === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    role="menuitemradio"
                                    aria-checked={active}
                                    onClick={() => {
                                        setTheme(opt.value);
                                        setOpenMenu(null);
                                    }}
                                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition cursor-pointer ${
                                        active
                                            ? 'bg-emerald-50 text-emerald-800'
                                            : 'text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <Icon className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                        <span>{t(opt.labelKey)}</span>
                                    </span>
                                    {active && (
                                        <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
