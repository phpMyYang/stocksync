import { Component } from 'react';
import {
    Check,
    Copy,
    Home,
    LayoutDashboard,
    RefreshCw,
    RotateCcw,
    ShieldCheck,
} from 'lucide-react';
import SystemStatusVisual from './SystemStatusVisual';
import { translate } from '../../lib/i18n';

function generateClientErrorId() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
        now.getHours()
    )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `UI-${stamp}-${rand}`;
}

function readLocale() {
    if (typeof window === 'undefined') return 'en';
    const stored = window.localStorage.getItem('stocksync_locale');
    return stored === 'fil' ? 'fil' : 'en';
}

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            errorId: null,
            copied: false,
        };
    }

    static getDerivedStateFromError() {
        return {
            hasError: true,
            errorId: generateClientErrorId(),
            copied: false,
        };
    }

    componentDidUpdate(prevProps) {
        if (this.state.hasError && this.props.resetKey !== prevProps.resetKey) {
            this.setState({ hasError: false, errorId: null, copied: false });
        }
    }

    componentDidCatch(error, errorInfo) {
        if (import.meta.env.DEV) {
            console.error('StockSync UI ErrorBoundary caught an error:', error, errorInfo);
        }
    }

    handleRetryModule = () => {
        this.setState({ hasError: false, errorId: null, copied: false });
        if (typeof this.props.onRetry === 'function') {
            this.props.onRetry();
        }
    };

    handleReload = () => {
        window.location.reload();
    };

    handleGoWorkspace = () => {
        window.location.assign(this.props.dashboardHref || '/');
    };

    handleGoHome = () => {
        window.location.assign('/');
    };

    handleCopyRef = async () => {
        if (!this.state.errorId || !navigator.clipboard) return;
        try {
            await navigator.clipboard.writeText(this.state.errorId);
            this.setState({ copied: true });
            setTimeout(() => this.setState({ copied: false }), 1800);
        } catch {
            // Ignore clipboard errors.
        }
    };

    render() {
        if (!this.state.hasError) {
            return this.props.children;
        }

        const locale = this.props.locale || readLocale();
        const t = (key, params) => translate(locale, key, params);
        const variant = this.props.variant || 'fullscreen';
        const moduleName = this.props.moduleName || '';
        const schoolName = this.props.schoolName || 'StockSync Academy';
        const schoolLogo = this.props.schoolLogo || null;
        const dashboardHref = this.props.dashboardHref || null;

        // In-Workspace Module Crash Card (keeps Sidebar & Navbar functional)
        if (variant === 'module') {
            return (
                <div className="rounded-3xl border border-rose-200/80 dark:border-rose-900/60 bg-white dark:bg-[#101c16] shadow-sm overflow-hidden">
                    <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 via-red-500 to-rose-400" />
                    <div className="p-6 sm:p-8 max-w-xl mx-auto text-center space-y-5">
                        <SystemStatusVisual
                            status="crash"
                            badgeLabel={t('error.module_crash_badge')}
                            compact
                        />

                        <div className="space-y-1.5">
                            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                                {moduleName
                                    ? `${t('error.module_crash_title')}: ${moduleName}`
                                    : t('error.module_crash_title')}
                            </h2>
                            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                {t('error.module_crash_desc')}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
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

                            {this.state.errorId && (
                                <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 p-3 flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                            {t('error.reference_code')}
                                        </p>
                                        <p className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                            {this.state.errorId}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={this.handleCopyRef}
                                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#1c1417] px-2 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300 cursor-pointer shrink-0"
                                    >
                                        {this.state.copied ? (
                                            <Check className="h-3 w-3" />
                                        ) : (
                                            <Copy className="h-3 w-3" />
                                        )}
                                        {this.state.copied
                                            ? t('error.copied_code')
                                            : t('error.copy_code')}
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={this.handleRetryModule}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition cursor-pointer"
                            >
                                <RefreshCw className="h-4 w-4" />
                                {t('error.retry_module')}
                            </button>
                            <button
                                type="button"
                                onClick={this.handleReload}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                            >
                                <RotateCcw className="h-4 w-4" />
                                {t('error.try_again')}
                            </button>
                            {dashboardHref && (
                                <button
                                    type="button"
                                    onClick={this.handleGoWorkspace}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition cursor-pointer"
                                >
                                    <LayoutDashboard className="h-4 w-4" />
                                    {t('error.open_workspace')}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            );
        }

        // Fullscreen Root Crash Fallback
        return (
            <div className="relative min-h-screen overflow-x-clip bg-[#f4faf5] dark:bg-[#08110c] text-slate-900 dark:text-slate-100 flex flex-col">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-80 w-[34rem] rounded-full blur-3xl bg-rose-400/15 dark:bg-rose-500/10"
                />

                <header className="relative z-40 w-full border-b border-emerald-100/90 dark:border-emerald-950/80 bg-white/85 dark:bg-[#0e1914]/90 backdrop-blur">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-2.5">
                        {schoolLogo ? (
                            <img
                                src={`/storage/${schoolLogo}`}
                                alt={schoolName}
                                className="h-9 w-9 rounded-xl object-cover border border-emerald-200 dark:border-emerald-800 shrink-0"
                            />
                        ) : (
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white font-extrabold text-xs shrink-0">
                                SS
                            </span>
                        )}
                        <div>
                            <p className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                                Stock
                                <span className="text-emerald-600 dark:text-emerald-400">Sync</span>
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                {schoolName}
                            </p>
                        </div>
                    </div>
                </header>

                <main className="relative z-10 flex-1 flex items-center justify-center p-6">
                    <div className="w-full max-w-lg rounded-3xl border border-emerald-100/90 dark:border-emerald-900/70 bg-white dark:bg-[#101c16] shadow-xl overflow-hidden">
                        <div className="h-1.5 w-full bg-gradient-to-r from-rose-500 via-red-500 to-rose-400" />
                        <div className="p-6 sm:p-9 text-center space-y-5">
                            <SystemStatusVisual status="crash" badgeLabel={t('error.badge_500')} />

                            <div className="space-y-2">
                                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                                    {t('error.app_crash_title')}
                                </h1>
                                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {t('error.app_crash_desc')}
                                </p>
                            </div>

                            {this.state.errorId && (
                                <div className="rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/20 px-4 py-2.5 flex items-center justify-between gap-2 text-left">
                                    <div className="min-w-0">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                            {t('error.reference_code')}
                                        </p>
                                        <p className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                            {this.state.errorId}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={this.handleCopyRef}
                                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-[#1c1417] px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 cursor-pointer shrink-0"
                                    >
                                        {this.state.copied ? (
                                            <Check className="h-3.5 w-3.5" />
                                        ) : (
                                            <Copy className="h-3.5 w-3.5" />
                                        )}
                                        {this.state.copied
                                            ? t('error.copied_code')
                                            : t('error.copy_code')}
                                    </button>
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={this.handleReload}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
                                >
                                    <RotateCcw className="h-4 w-4" />
                                    {t('error.try_again')}
                                </button>
                                {dashboardHref && (
                                    <button
                                        type="button"
                                        onClick={this.handleGoWorkspace}
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 px-4 py-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300 transition cursor-pointer"
                                    >
                                        <LayoutDashboard className="h-4 w-4" />
                                        {t('error.open_workspace')}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={this.handleGoHome}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#14231c] hover:bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
                                >
                                    <Home className="h-4 w-4" />
                                    {t('error.back_home')}
                                </button>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        );
    }
}
