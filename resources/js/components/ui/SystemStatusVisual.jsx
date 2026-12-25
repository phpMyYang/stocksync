import {
    AlertTriangle,
    Clock,
    Compass,
    Lock,
    PackageSearch,
    ServerCrash,
    Settings,
    ShieldAlert,
    Wrench,
} from 'lucide-react';

const TONE_MAP = {
    emerald: {
        halo: 'from-emerald-400/20 via-teal-300/10 to-transparent',
        ring: 'border-emerald-200/90 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/60',
        iconBox:
            'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25',
        accentChip:
            'bg-white dark:bg-[#13221b] border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300',
        badge: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300',
        dot: 'bg-emerald-500',
        codeText: 'text-emerald-700/15 dark:text-emerald-400/15',
    },
    amber: {
        halo: 'from-amber-400/25 via-orange-300/10 to-transparent',
        ring: 'border-amber-200/90 dark:border-amber-700/50 bg-amber-50/90 dark:bg-amber-950/40',
        iconBox:
            'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25',
        accentChip:
            'bg-white dark:bg-[#1b1a12] border-amber-200 dark:border-amber-700/60 text-amber-700 dark:text-amber-300',
        badge: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200',
        dot: 'bg-amber-500',
        codeText: 'text-amber-700/15 dark:text-amber-400/15',
    },
    rose: {
        halo: 'from-rose-400/20 via-red-300/10 to-transparent',
        ring: 'border-rose-200/90 dark:border-rose-800/60 bg-rose-50/90 dark:bg-rose-950/40',
        iconBox:
            'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-600/25',
        accentChip:
            'bg-white dark:bg-[#221318] border-rose-200 dark:border-rose-800/60 text-rose-600 dark:text-rose-300',
        badge: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-200',
        dot: 'bg-rose-500',
        codeText: 'text-rose-700/15 dark:text-rose-400/15',
    },
};

export function resolveStatusMeta(status) {
    if (status === 404) {
        return {
            tone: 'emerald',
            MainIcon: PackageSearch,
            SubIcon: Compass,
            pulse: false,
            spinSub: false,
            codeLabel: '404',
        };
    }

    if (status === 503) {
        return {
            tone: 'amber',
            MainIcon: Wrench,
            SubIcon: Settings,
            pulse: true,
            spinSub: true,
            codeLabel: '503',
        };
    }

    if (status === 401 || status === 403) {
        return {
            tone: 'amber',
            MainIcon: Lock,
            SubIcon: ShieldAlert,
            pulse: false,
            spinSub: false,
            codeLabel: String(status),
        };
    }

    if (status === 429) {
        return {
            tone: 'amber',
            MainIcon: Clock,
            SubIcon: AlertTriangle,
            pulse: true,
            spinSub: false,
            codeLabel: '429',
        };
    }

    if (status === 'crash') {
        return {
            tone: 'rose',
            MainIcon: AlertTriangle,
            SubIcon: ServerCrash,
            pulse: false,
            spinSub: false,
            codeLabel: 'UI',
        };
    }

    return {
        tone: 'rose',
        MainIcon: ServerCrash,
        SubIcon: AlertTriangle,
        pulse: false,
        spinSub: false,
        codeLabel: String(status || 500),
    };
}

export default function SystemStatusVisual({ status = 500, badgeLabel = '', compact = false }) {
    const meta = resolveStatusMeta(status);
    const styles = TONE_MAP[meta.tone] || TONE_MAP.rose;
    const { MainIcon, SubIcon } = meta;

    return (
        <div className={`relative flex flex-col items-center ${compact ? 'gap-3' : 'gap-4'}`}>
            {badgeLabel && (
                <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold tracking-wide uppercase ${styles.badge}`}
                >
                    <span className="relative flex h-2 w-2">
                        {meta.pulse && (
                            <span
                                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${styles.dot}`}
                            />
                        )}
                        <span
                            className={`relative inline-flex h-2 w-2 rounded-full ${styles.dot}`}
                        />
                    </span>
                    {badgeLabel}
                </span>
            )}

            <div className="relative flex items-center justify-center py-2">
                {!compact && (
                    <span
                        aria-hidden="true"
                        className={`pointer-events-none select-none font-mono text-7xl sm:text-8xl font-black tracking-tighter leading-none ${styles.codeText}`}
                    >
                        {meta.codeLabel}
                    </span>
                )}

                <div
                    className={`${
                        compact ? 'relative' : 'absolute'
                    } flex items-center justify-center`}
                >
                    <div
                        className={`relative flex ${
                            compact ? 'h-16 w-16' : 'h-20 w-20'
                        } items-center justify-center rounded-3xl border ${styles.ring}`}
                    >
                        <div
                            className={`flex ${
                                compact ? 'h-12 w-12 rounded-2xl' : 'h-14 w-14 rounded-2xl'
                            } items-center justify-center ${styles.iconBox}`}
                        >
                            <MainIcon className={compact ? 'h-6 w-6' : 'h-7 w-7'} />
                        </div>

                        <span
                            className={`absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-xl border shadow-sm ${styles.accentChip}`}
                        >
                            <SubIcon
                                className={`h-3.5 w-3.5 ${
                                    meta.spinSub ? 'animate-[spin_8s_linear_infinite]' : ''
                                }`}
                            />
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
