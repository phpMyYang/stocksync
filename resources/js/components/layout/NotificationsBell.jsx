import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import {
    AlertTriangle,
    ArrowRight,
    Ban,
    Bell,
    BellOff,
    Check,
    CheckCheck,
    ClipboardList,
    Clock,
    FileSpreadsheet,
    Gift,
    Package,
    RefreshCw,
    ShieldAlert,
    SlidersHorizontal,
} from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import { canStaffAccessHref } from '../../lib/staffRouteAccess';
import { usePreferences } from '../../contexts/PreferencesContext';

const ICON_MAP = {
    requisition: ClipboardList,
    void: Ban,
    shift: Clock,
    adjustment: SlidersHorizontal,
    stock: Package,
    gift: Gift,
    shield: ShieldAlert,
    alert: AlertTriangle,
    audit: FileSpreadsheet,
    bell: Bell,
};

const TONE_CLASSES = {
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
    blue: 'bg-blue-100 text-blue-700',
    violet: 'bg-violet-50 text-violet-700',
};

function buildCsrfHeaders() {
    const headers = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };
    if (typeof document === 'undefined') return headers;

    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
    if (match && match[1]) {
        headers['X-XSRF-TOKEN'] = decodeURIComponent(match[1]);
    } else {
        const meta = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
        if (meta) headers['X-CSRF-TOKEN'] = meta;
    }

    return headers;
}

function formatRelativeTime(iso, t) {
    if (!iso) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return t('notif.just_now');
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return t('notif.mins_ago', { count: mins });
    const hours = Math.floor(mins / 60);
    if (hours < 24) return t('notif.hours_ago', { count: hours });
    return t('notif.days_ago', { count: Math.floor(hours / 24) });
}

export default function NotificationsBell() {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const userId = auth?.user?.id;
    const userRole = auth?.user?.role;
    const userPerms = auth?.permissions || {};

    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState('all');
    const [items, setItems] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [markingAll, setMarkingAll] = useState(false);

    const containerRef = useRef(null);
    const knownIdsRef = useRef(new Set());
    const hasLoadedOnceRef = useRef(false);

    const applyFeed = useCallback(
        (data, { notifyFresh = false } = {}) => {
            const nextItems = Array.isArray(data.items) ? data.items : [];
            const nextUnread = Number(data.unread_count || 0);
            const nextTotal = Number(data.total_count ?? nextItems.length);

            if (notifyFresh && hasLoadedOnceRef.current) {
                const fresh = nextItems.find(
                    (item) => !item.is_read && !knownIdsRef.current.has(item.id)
                );
                if (fresh) {
                    sileo.info({
                        title: t('notif.toast_new_title'),
                        description: t(fresh.title_key, fresh.title_params || {}),
                    });
                }
            }

            knownIdsRef.current = new Set(nextItems.map((item) => item.id));
            hasLoadedOnceRef.current = true;
            setItems(nextItems);
            setUnreadCount(nextUnread);
            setTotalCount(nextTotal);
        },
        [t]
    );

    const lastFetchAtRef = useRef(0);

    const fetchNotifications = useCallback(
        async ({ silent = true, notifyFresh = true, force = false } = {}) => {
            if (!userId) return;
            const now = Date.now();
            if (!force && silent && now - lastFetchAtRef.current < 5000) {
                return;
            }
            lastFetchAtRef.current = now;
            if (!silent) setLoading(true);
            try {
                const res = await fetch('/api/notifications', {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    credentials: 'same-origin',
                });
                if (res.status === 401) {
                    window.location.replace('/login');
                    return;
                }
                if (!res.ok) return;
                const data = await res.json();
                applyFeed(data, { notifyFresh });
            } catch {
                // Keep existing state on transient network failure
            } finally {
                if (!silent) setLoading(false);
            }
        },
        [userId, applyFeed]
    );

    useEffect(() => {
        if (!userId) return undefined;
        fetchNotifications({ silent: false, force: true });

        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                fetchNotifications({ silent: true, force: true });
            }
        }, 30_000);

        const onFocus = () => fetchNotifications({ silent: true });
        window.addEventListener('focus', onFocus);

        const removeFinishListener = router.on('finish', () => {
            fetchNotifications({ silent: true });
        });

        const onRealtimeSync = (e) => {
            fetchNotifications({
                silent: true,
                notifyFresh: !e.detail?.suppressToast,
                force: true,
            });
        };
        window.addEventListener('stocksync:notifications-sync', onRealtimeSync);

        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', onFocus);
            window.removeEventListener('stocksync:notifications-sync', onRealtimeSync);
            removeFinishListener?.();
        };
    }, [userId, fetchNotifications]);

    useEffect(() => {
        if (!open) return undefined;
        const onPointerDown = (e) => {
            if (!containerRef.current?.contains(e.target)) {
                setOpen(false);
            }
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const visibleItems = useMemo(
        () => (tab === 'unread' ? items.filter((i) => !i.is_read) : items),
        [items, tab]
    );

    const markSingleRead = async (item, e = null) => {
        if (e) e.stopPropagation();
        if (item.is_read) return;

        setItems((prev) =>
            prev.map((row) => (row.id === item.id ? { ...row, is_read: true } : row))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));

        try {
            const res = await fetch(`/api/notifications/${encodeURIComponent(item.id)}/read`, {
                method: 'POST',
                headers: buildCsrfHeaders(),
                credentials: 'same-origin',
            });
            if (res.ok) {
                const data = await res.json();
                applyFeed(data);
            } else {
                fetchNotifications({ silent: true });
            }
        } catch {
            fetchNotifications({ silent: true });
        }
    };

    const handleItemOpen = async (item) => {
        if (!item.is_read) {
            await markSingleRead(item);
        }
        setOpen(false);
        if (!item.href) return;
        if (!canStaffAccessHref(userRole, userPerms, item.href)) {
            sileo.warning({
                title: t('notif.staff.module_locked_title'),
                description: t('notif.staff.module_locked_desc'),
            });
            return;
        }
        router.visit(item.href);
    };

    const handleMarkAllRead = async () => {
        if (unreadCount === 0 || markingAll) return;
        setMarkingAll(true);
        try {
            const res = await fetch('/api/notifications/read-all', {
                method: 'POST',
                headers: buildCsrfHeaders(),
                credentials: 'same-origin',
            });
            if (res.ok) {
                const data = await res.json();
                applyFeed(data);
            } else {
                fetchNotifications({ silent: true });
            }
        } catch {
            fetchNotifications({ silent: true });
        } finally {
            setMarkingAll(false);
        }
    };

    const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                title={t('notif.bell_label')}
                aria-label={t('notif.bell_label')}
                onClick={() => {
                    const next = !open;
                    setOpen(next);
                    if (next) fetchNotifications({ silent: false });
                }}
                className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
                    open
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200/60'
                        : 'border-emerald-200/80 bg-[#f6fbf7] text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300'
                }`}
            >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold font-mono flex items-center justify-center shadow-xs ring-2 ring-white">
                        {badgeText}
                    </span>
                )}
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-1.5rem))] rounded-2xl border border-emerald-100 bg-white shadow-2xl ring-1 ring-slate-900/5 z-50 overflow-hidden"
                >
                    <div className="px-4 py-3 border-b border-emerald-100 bg-[#f7fcf8] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                            <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                {t('notif.heading')}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                                {t('notif.live_badge')}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    disabled={markingAll}
                                    onClick={handleMarkAllRead}
                                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                                >
                                    <CheckCheck className="h-3.5 w-3.5" />
                                    <span>{t('notif.mark_all_read')}</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => fetchNotifications({ silent: false })}
                                title={t('notif.refresh_label')}
                                aria-label={t('notif.refresh_label')}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-emerald-700 hover:border-emerald-200 transition cursor-pointer"
                            >
                                <RefreshCw
                                    className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                                />
                            </button>
                        </div>
                    </div>

                    <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                            {[
                                { id: 'all', label: t('notif.tab_all', { count: items.length }) },
                                {
                                    id: 'unread',
                                    label: t('notif.tab_unread', { count: unreadCount }),
                                },
                            ].map((itemTab) => (
                                <button
                                    key={itemTab.id}
                                    type="button"
                                    onClick={() => setTab(itemTab.id)}
                                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                        tab === itemTab.id
                                            ? 'bg-emerald-600 text-white'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    {itemTab.label}
                                </button>
                            ))}
                        </div>
                        {totalCount > 0 && (
                            <span className="text-[10px] font-medium text-slate-400">
                                {t('notif.showing_latest', {
                                    count: items.length,
                                    total: totalCount,
                                })}
                            </span>
                        )}
                    </div>

                    <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
                        {visibleItems.map((item) => {
                            const Icon = ICON_MAP[item.icon] || Bell;
                            const iconStyle = TONE_CLASSES[item.tone] || TONE_CLASSES.emerald;
                            return (
                                <div
                                    key={item.id}
                                    className={`px-4 py-3 flex items-start gap-3 transition ${
                                        item.is_read
                                            ? 'bg-white hover:bg-slate-50 opacity-80'
                                            : 'bg-emerald-50/40 hover:bg-emerald-50/80'
                                    }`}
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleItemOpen(item)}
                                        className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                                    >
                                        <span
                                            className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
                                        >
                                            <Icon className="h-4 w-4" />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start gap-1.5">
                                                <p className="text-xs font-bold text-slate-900 leading-snug">
                                                    {t(item.title_key, item.title_params || {})}
                                                </p>
                                                {!item.is_read && (
                                                    <span className="mt-1 h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                                                )}
                                            </div>
                                            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed line-clamp-2">
                                                {t(item.body_key, item.body_params || {})}
                                            </p>
                                            {item.timestamp && (
                                                <p className="text-[10px] font-mono text-slate-400 mt-1">
                                                    {formatRelativeTime(item.timestamp, t)}
                                                </p>
                                            )}
                                        </div>
                                    </button>

                                    {!item.is_read && (
                                        <button
                                            type="button"
                                            onClick={(e) => markSingleRead(item, e)}
                                            title={t('notif.mark_read')}
                                            aria-label={t('notif.mark_read')}
                                            className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                                        >
                                            <Check className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}

                        {visibleItems.length === 0 && (
                            <div className="p-4">
                                <EmptyState
                                    icon={BellOff}
                                    tone="emerald"
                                    compact
                                    title={
                                        tab === 'unread'
                                            ? t('notif.empty_unread_title')
                                            : t('notif.empty_all_title')
                                    }
                                    description={
                                        tab === 'unread'
                                            ? t('notif.empty_unread_desc')
                                            : t('notif.empty_all_desc')
                                    }
                                />
                            </div>
                        )}
                    </div>

                    <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400">{t('notif.footer_hint')}</span>
                        <Link
                            href="/notifications"
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline"
                        >
                            {t('notif.view_all')}
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
