import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    Building2,
    Check,
    Clock,
    Copy,
    Home,
    LayoutDashboard,
    LogIn,
    Mail,
    Phone,
    RefreshCw,
    ShieldCheck,
} from 'lucide-react';
import FlashToaster from '../components/FlashToaster';
import LegalFooterLinks from '../components/legal/LegalFooterLinks';
import PreferencesControls from '../components/layout/PreferencesControls';
import SystemStatusVisual from '../components/ui/SystemStatusVisual';
import { usePreferences } from '../contexts/PreferencesContext';

const TITLE_KEYS = {
    401: 'error.401',
    403: 'error.403',
    404: 'error.404',
    405: 'error.405',
    413: 'error.413',
    419: 'error.419',
    429: 'error.429',
    500: 'error.500',
    503: 'error.title_503',
};

const BADGE_KEYS = {
    403: 'error.badge_403',
    404: 'error.badge_404',
    429: 'error.badge_429',
    500: 'error.badge_500',
    503: 'error.badge_503',
};

const SUBTITLE_KEYS = {
    403: 'error.subtitle_403',
    404: 'error.subtitle_404',
    429: 'error.subtitle_429',
    500: 'error.subtitle_500',
    503: 'error.subtitle_503',
};

const TOP_BAR_GRADIENT = {
    404: 'from-emerald-500 via-teal-500 to-emerald-400',
    503: 'from-amber-500 via-orange-400 to-amber-500',
    401: 'from-amber-500 via-orange-500 to-amber-400',
    403: 'from-amber-500 via-rose-500 to-amber-400',
    429: 'from-amber-500 via-orange-400 to-amber-500',
};

const AMBIENT_GLOW = {
    404: 'bg-emerald-400/15 dark:bg-emerald-500/10',
    503: 'bg-amber-400/20 dark:bg-amber-500/10',
    403: 'bg-amber-400/15 dark:bg-amber-500/10',
    429: 'bg-amber-400/15 dark:bg-amber-500/10',
};

export default function ErrorPage({
    status = 500,
    message = '',
    isMaintenance = false,
    requestedPath = '',
    errorId = null,
    roleDashboard = null,
    schoolName: propSchoolName = null,
    schoolLogo: propSchoolLogo = null,
    supportContact = null,
}) {
    const pageProps = usePage().props || {};
    const { t } = usePreferences();
    const [reloading, setReloading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [liveMessage, setLiveMessage] = useState(message);

    useEffect(() => {
        setLiveMessage(message);
    }, [message]);

    useEffect(() => {
        if (status !== 503) return undefined;
        const onNoticeUpdate = (e) => {
            if (e?.detail?.message) {
                setLiveMessage(e.detail.message);
            }
        };
        window.addEventListener('stocksync:maintenance-message-updated', onNoticeUpdate);
        return () =>
            window.removeEventListener('stocksync:maintenance-message-updated', onNoticeUpdate);
    }, [status]);

    const schoolName = propSchoolName || pageProps.schoolName || 'StockSync Academy';
    const schoolLogo = propSchoolLogo || pageProps.schoolLogo || null;
    const isMaint = isMaintenance || status === 503;
    const isNotFound = status === 404;
    const isAuthRestriction = status === 401 || status === 403;
    const isServerErr = status >= 500 && !isMaint;

    const title = t(TITLE_KEYS[status] || 'error.unexpected');
    const badgeLabel = t(BADGE_KEYS[status] || 'error.badge_default');
    const subtitle = t(SUBTITLE_KEYS[status] || 'error.default_msg');
    const barClass = TOP_BAR_GRADIENT[status] || 'from-rose-500 via-red-500 to-rose-400';
    const glowClass = AMBIENT_GLOW[status] || 'bg-rose-400/15 dark:bg-rose-500/10';

    const handleReload = () => {
        setReloading(true);
        window.location.reload();
    };

    const handleCopyRef = async () => {
        if (!errorId || !navigator.clipboard) return;
        try {
            await navigator.clipboard.writeText(errorId);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            // Ignore clipboard errors in restricted browsers.
        }
    };

    const hasContact =
        supportContact &&
        (supportContact.email || supportContact.mobile || supportContact.telephone);

    return (
        <div className="relative min-h-screen overflow-x-clip bg-[#f4faf5] dark:bg-[#08110c] text-slate-900 dark:text-slate-100 flex flex-col">
            <Head title={`${status} - ${title}`} />
            <FlashToaster />

            {/* Subtle Ambient Backdrop */}
            <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-80 w-[34rem] rounded-full blur-3xl ${glowClass}`}
            />

            {/* Top Brand & Preferences Header (z-40 keeps dropdowns above main card) */}
            <header className="relative z-40 w-full border-b border-emerald-100/90 dark:border-emerald-950/80 bg-white/85 dark:bg-[#0e1914]/90 backdrop-blur">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
                    <Link
                        href={isMaint ? '/login' : roleDashboard || '/'}
                        className="flex items-center gap-2.5 min-w-0"
                    >
                        {schoolLogo ? (
                            <img
                                src={`/storage/${schoolLogo}`}
                                alt={schoolName}
                                className="h-9 w-9 rounded-xl object-cover border border-emerald-200 dark:border-emerald-800 shrink-0"
                            />
                        ) : (
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-xs shadow-xs shrink-0">
                                SS
                            </span>
                        )}
                        <div className="min-w-0">
                            <p className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                                Stock
                                <span className="text-emerald-600 dark:text-emerald-400">Sync</span>
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px] sm:max-w-xs">
                                {schoolName}
                            </p>
                        </div>
                    </Link>

                    <PreferencesControls compact />
                </div>
            </header>

            {/* Main Centered Executive Card */}
            <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
                <div className="w-full max-w-xl rounded-3xl border border-emerald-100/90 dark:border-emerald-900/70 bg-white dark:bg-[#101c16] shadow-xl shadow-emerald-950/5 dark:shadow-black/40 overflow-hidden">
                    <div className={`h-1.5 w-full bg-gradient-to-r ${barClass}`} />

                    <div className="p-6 sm:p-9 text-center space-y-6">
                        <SystemStatusVisual status={status} badgeLabel={badgeLabel} />

                        <div className="space-y-2">
                            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                {title}
                            </h1>
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-md mx-auto">
                                {isMaint ? subtitle : message || subtitle}
                            </p>
                            {!isMaint && message && message !== subtitle && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                                    {subtitle}
                                </p>
                            )}
                        </div>

                        {/* 404: Requested Address Pill */}
                        {isNotFound && requestedPath && requestedPath !== '/' && (
                            <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/60 bg-[#f6fbf7] dark:bg-[#14231c] px-4 py-3 text-left">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400">
                                    {t('error.requested_path')}
                                </p>
                                <p className="mt-1 font-mono text-xs text-emerald-800 dark:text-emerald-300 break-all">
                                    {requestedPath}
                                </p>
                            </div>
                        )}

                        {/* 503: Official Admin Notice & Data Reassurance */}
                        {isMaint && (
                            <div className="space-y-3 text-left">
                                <div className="rounded-2xl border border-amber-200 dark:border-amber-700/50 bg-amber-50/80 dark:bg-amber-950/30 p-4">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                                        {t('error.admin_notice')}
                                    </p>
                                    <p className="mt-1.5 text-sm font-medium text-amber-950 dark:text-amber-100 leading-relaxed">
                                        {liveMessage || subtitle}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-[#f6fbf7] dark:bg-[#14231c] p-3 flex items-start gap-2.5">
                                        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                                {t('error.safe_data_title')}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {t('error.safe_data_desc')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="rounded-xl border border-emerald-100 dark:border-emerald-900/60 bg-[#f6fbf7] dark:bg-[#14231c] p-3 flex items-start gap-2.5">
                                        <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                                {t('error.auto_resume_title')}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {t('error.auto_resume_desc')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 500: Data Safety & Copyable Incident Reference Code */}
                        {isServerErr && (
                            <div className="space-y-3 text-left">
                                <div className="rounded-2xl border border-emerald-100 dark:border-emerald-900/60 bg-[#f6fbf7] dark:bg-[#14231c] px-4 py-3 flex items-start gap-3">
                                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                            {t('error.safe_data_title')}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                            {t('error.safe_data_desc')}
                                        </p>
                                    </div>
                                </div>

                                {errorId && (
                                    <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 px-4 py-2.5 flex items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                                {t('error.reference_code')}
                                            </p>
                                            <p className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                                {errorId}
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleCopyRef}
                                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#1c1417] px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 transition cursor-pointer shrink-0"
                                        >
                                            {copied ? (
                                                <Check className="h-3.5 w-3.5" />
                                            ) : (
                                                <Copy className="h-3.5 w-3.5" />
                                            )}
                                            {copied ? t('error.copied_code') : t('error.copy_code')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Action Buttons (No redundant Go Back) */}
                        {isMaint ? (
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={handleReload}
                                    disabled={reloading}
                                    className="inline-flex items-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-70 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
                                >
                                    <RefreshCw
                                        className={`h-4 w-4 ${reloading ? 'animate-spin' : ''}`}
                                    />
                                    {reloading
                                        ? t('error.checking_status')
                                        : t('error.check_status')}
                                </button>
                                <Link
                                    href="/login"
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 dark:hover:bg-[#1a2e25] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                                >
                                    <LogIn className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                    {t('error.admin_sign_in')}
                                </Link>
                            </div>
                        ) : isNotFound ? (
                            <div className="space-y-3 pt-1">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    {t('error.quick_links')}
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-2.5">
                                    {roleDashboard ? (
                                        <>
                                            <Link
                                                href={roleDashboard}
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                                            >
                                                <LayoutDashboard className="h-4 w-4" />
                                                {t('error.open_workspace')}
                                            </Link>
                                            <Link
                                                href="/"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 dark:hover:bg-[#1a2e25] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                                            >
                                                <Home className="h-4 w-4" />
                                                {t('error.back_home')}
                                            </Link>
                                            <Link
                                                href="/request-supplies"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/70 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition"
                                            >
                                                <Building2 className="h-4 w-4" />
                                                {t('error.dept_portal')}
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <Link
                                                href="/"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                                            >
                                                <Home className="h-4 w-4" />
                                                {t('error.back_home')}
                                            </Link>
                                            <Link
                                                href="/request-supplies"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/70 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition"
                                            >
                                                <Building2 className="h-4 w-4" />
                                                {t('error.dept_portal')}
                                            </Link>
                                            <Link
                                                href="/login"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 dark:hover:bg-[#1a2e25] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                                            >
                                                <LogIn className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                                                {t('landing.nav.sign_in')}
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        ) : isAuthRestriction ? (
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                                {roleDashboard ? (
                                    <Link
                                        href={roleDashboard}
                                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                                    >
                                        <LayoutDashboard className="h-4 w-4" />
                                        {t('error.open_workspace')}
                                    </Link>
                                ) : (
                                    <Link
                                        href="/login"
                                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition"
                                    >
                                        <LogIn className="h-4 w-4" />
                                        {t('landing.nav.sign_in')}
                                    </Link>
                                )}
                                <Link
                                    href="/"
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 dark:hover:bg-[#1a2e25] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                                >
                                    <Home className="h-4 w-4" />
                                    {t('error.back_home')}
                                </Link>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={handleReload}
                                    disabled={reloading}
                                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-70 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
                                >
                                    <RefreshCw
                                        className={`h-4 w-4 ${reloading ? 'animate-spin' : ''}`}
                                    />
                                    {t('error.try_again')}
                                </button>
                                {roleDashboard && (
                                    <Link
                                        href={roleDashboard}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-100/70 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition"
                                    >
                                        <LayoutDashboard className="h-4 w-4" />
                                        {t('error.open_workspace')}
                                    </Link>
                                )}
                                <Link
                                    href="/"
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 dark:hover:bg-[#1a2e25] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                                >
                                    <Home className="h-4 w-4" />
                                    {t('error.back_home')}
                                </Link>
                            </div>
                        )}

                        {/* Optional Support Contact Footer inside Card (503 / 500 / 403) */}
                        {hasContact && (
                            <div className="pt-4 border-t border-slate-100 dark:border-emerald-900/60 space-y-2">
                                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    {t('error.need_help')}
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                                    {supportContact.email && (
                                        <a
                                            href={`mailto:${supportContact.email}`}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#14231c] px-3 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition"
                                        >
                                            <Mail className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                            {supportContact.email}
                                        </a>
                                    )}
                                    {(supportContact.mobile || supportContact.telephone) && (
                                        <a
                                            href={`tel:${supportContact.mobile || supportContact.telephone}`}
                                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#14231c] px-3 py-1.5 font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-300 hover:text-emerald-700 transition"
                                        >
                                            <Phone className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                            {supportContact.mobile || supportContact.telephone}
                                        </a>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <footer className="relative z-10 border-t border-emerald-100/90 dark:border-emerald-950/80 bg-white/80 dark:bg-[#0e1914]/90 py-4 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
                    <span>
                        © {new Date().getFullYear()} {schoolName}.
                    </span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
