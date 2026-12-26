import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translate } from '../lib/i18n';

const THEME_STORAGE_KEY = 'stocksync_theme';
const LOCALE_STORAGE_KEY = 'stocksync_locale';

const PREFERENCES_CONTEXT_KEY = '__stocksync_preferences_context__';

const PreferencesContext =
    globalThis[PREFERENCES_CONTEXT_KEY] ||
    (globalThis[PREFERENCES_CONTEXT_KEY] = createContext({
        theme: 'light',
        resolvedTheme: 'light',
        setTheme: () => {},
        locale: 'en',
        setLocale: () => {},
        t: (key, params) => translate('en', key, params),
    }));

function getSystemDark() {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function readStoredTheme() {
    if (typeof window === 'undefined') return 'light';
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return ['light', 'dark', 'system'].includes(stored) ? stored : 'light';
}

function readStoredLocale() {
    if (typeof window === 'undefined') return 'en';
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return ['en', 'fil'].includes(stored) ? stored : 'en';
}

export function PreferencesProvider({ children }) {
    const [theme, setThemeState] = useState(readStoredTheme);
    const [systemDark, setSystemDark] = useState(getSystemDark);
    const [locale, setLocaleState] = useState(readStoredLocale);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (e) => setSystemDark(e.matches);

        setSystemDark(media.matches);
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);

    const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;
        root.classList.toggle('dark', resolvedTheme === 'dark');
        root.style.colorScheme = resolvedTheme;
    }, [resolvedTheme]);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        document.documentElement.lang = locale;
    }, [locale]);

    const setTheme = useCallback((nextTheme) => {
        if (!['light', 'dark', 'system'].includes(nextTheme)) return;
        setThemeState(nextTheme);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        }
    }, []);

    const setLocale = useCallback((nextLocale) => {
        if (!['en', 'fil'].includes(nextLocale)) return;
        setLocaleState(nextLocale);
        if (typeof window !== 'undefined') {
            window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
        }
    }, []);

    const t = useCallback((key, params = {}) => translate(locale, key, params), [locale]);

    const value = useMemo(
        () => ({
            theme,
            resolvedTheme,
            setTheme,
            locale,
            setLocale,
            t,
        }),
        [theme, resolvedTheme, setTheme, locale, setLocale, t]
    );

    return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
    return useContext(PreferencesContext);
}
