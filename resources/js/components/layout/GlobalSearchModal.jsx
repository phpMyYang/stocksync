import { useEffect, useMemo, useRef, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import {
    Building2,
    ClipboardList,
    Clock,
    CornerDownLeft,
    FileSpreadsheet,
    FolderTree,
    Gift,
    GraduationCap,
    HelpCircle,
    KeyRound,
    Loader2,
    Package,
    Receipt,
    Search,
    SearchX,
    ShoppingCart,
    Truck,
    User,
    UserCircle,
    X,
} from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import { usePreferences } from '../../contexts/PreferencesContext';
import { canRoleAccessHref } from '../../lib/staffRouteAccess';

const RECENT_KEY = 'stocksync_recent_searches';

const RESULT_ICONS = {
    package: Package,
    student: GraduationCap,
    requisition: ClipboardList,
    department: Building2,
    receipt: Receipt,
    supplier: Truck,
    category: FolderTree,
    gift: Gift,
    user: User,
    audit: FileSpreadsheet,
    pos: ShoppingCart,
};

const ACCOUNT_SHORTCUTS = [
    {
        id: 'shortcut-profile',
        title: 'Account Profile',
        subtitle: 'Update your display name, email, and workspace avatar',
        badge: 'Settings',
        href: '/settings/profile',
        iconComponent: UserCircle,
    },
    {
        id: 'shortcut-password',
        title: 'Change Password',
        subtitle: 'Update your StockSync sign-in password',
        badge: 'Security',
        href: '/settings/password',
        iconComponent: KeyRound,
    },
    {
        id: 'shortcut-help',
        title: 'Help Center & Documentation',
        subtitle: 'Browse role-specific workflow guides and tips',
        badge: 'Guide',
        href: '/help-center',
        iconComponent: HelpCircle,
    },
];

function recentStorageKey(userId) {
    return userId ? `${RECENT_KEY}_${userId}` : RECENT_KEY;
}

function loadRecent(userId) {
    if (typeof window === 'undefined' || !userId) return [];
    try {
        const parsed = JSON.parse(window.localStorage.getItem(recentStorageKey(userId)) || '[]');
        return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
    } catch {
        return [];
    }
}

function saveRecent(userId, entry) {
    if (typeof window === 'undefined' || !userId) return;
    const prev = loadRecent(userId).filter((item) => item.href !== entry.href);
    const next = [
        { title: entry.title, subtitle: entry.subtitle || '', href: entry.href },
        ...prev,
    ].slice(0, 5);
    window.localStorage.setItem(recentStorageKey(userId), JSON.stringify(next));
}

export default function GlobalSearchModal({ open = false, onClose, navItems = [] }) {
    const { auth } = usePage().props;
    const userId = auth?.user?.id;
    const userRole = auth?.user?.role;
    const userPerms = auth?.permissions || {};
    const { t } = usePreferences();
    const [query, setQuery] = useState('');
    const [remoteGroups, setRemoteGroups] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchError, setSearchError] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const [recentItems, setRecentItems] = useState([]);
    const inputRef = useRef(null);
    const itemRefs = useRef([]);

    useEffect(() => {
        if (open) {
            const allowedRecent = loadRecent(userId).filter((item) =>
                canRoleAccessHref(userRole, userPerms, item.href)
            );
            setRecentItems(allowedRecent);
            setActiveIndex(0);
            setTimeout(() => inputRef.current?.focus(), 20);
        } else {
            setQuery('');
            setRemoteGroups([]);
            setSearchError('');
            setLoading(false);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return undefined;
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setRemoteGroups([]);
            setSearchError('');
            setLoading(false);
            return undefined;
        }

        const controller = new AbortController();
        setLoading(true);
        setSearchError('');
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
                    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                    credentials: 'same-origin',
                    signal: controller.signal,
                });
                if (res.status === 401) {
                    window.location.replace('/login');
                    return;
                }
                if (!res.ok) {
                    throw new Error(res.status === 429 ? 'rate_limit' : 'request_failed');
                }
                const json = await res.json();
                setRemoteGroups(Array.isArray(json.groups) ? json.groups : []);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    setRemoteGroups([]);
                    setSearchError(
                        err?.message === 'rate_limit'
                            ? 'Search rate limit reached. Please pause briefly and try again.'
                            : 'Live record search is temporarily unavailable.'
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 220);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [open, query]);

    const moduleItems = useMemo(() => {
        const navShortcuts = navItems.map((item) => ({
            id: `nav-${item.href}`,
            title: item.label,
            subtitle: item.href,
            badge: t('search.badge_module'),
            href: item.href,
            iconComponent: item.icon,
        }));
        const all = [...navShortcuts, ...ACCOUNT_SHORTCUTS];
        const needle = query.trim().toLowerCase();
        if (!needle) return all.slice(0, 8);
        return all.filter(
            (item) =>
                item.title.toLowerCase().includes(needle) ||
                item.subtitle.toLowerCase().includes(needle)
        );
    }, [navItems, query]);

    const sections = useMemo(() => {
        const list = [];
        const trimmed = query.trim();

        if (!trimmed && recentItems.length > 0) {
            list.push({
                key: 'recent',
                label: t('search.recent'),
                items: recentItems.map((r, idx) => ({
                    id: `recent-${idx}-${r.href}`,
                    title: r.title,
                    subtitle: r.subtitle || r.href,
                    badge: t('search.badge_recent'),
                    href: r.href,
                    iconComponent: Clock,
                })),
            });
        }

        if (moduleItems.length > 0) {
            list.push({
                key: 'modules',
                label: trimmed ? t('search.matching_modules') : t('search.quick_nav'),
                items: moduleItems,
            });
        }

        remoteGroups.forEach((group) => {
            if (group.items?.length > 0) {
                list.push({
                    key: group.key,
                    label: group.label,
                    items: group.items.map((item) => ({
                        ...item,
                        iconComponent: RESULT_ICONS[item.icon] || Search,
                    })),
                });
            }
        });

        return list;
    }, [query, recentItems, moduleItems, remoteGroups]);

    const flatItems = useMemo(() => sections.flatMap((section) => section.items), [sections]);

    useEffect(() => {
        setActiveIndex(0);
    }, [query, remoteGroups.length]);

    useEffect(() => {
        const el = itemRefs.current[activeIndex];
        if (el) {
            el.scrollIntoView({ block: 'nearest' });
        }
    }, [activeIndex]);

    const selectItem = (item) => {
        if (!item?.href) return;
        if (!canRoleAccessHref(userRole, userPerms, item.href)) {
            sileo.warning({
                title: t('notif.staff.module_locked_title'),
                description: t('notif.staff.module_locked_desc'),
            });
            return;
        }
        saveRecent(userId, item);
        onClose?.();
        router.visit(item.href);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onClose?.();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (flatItems.length > 0) {
                setActiveIndex((prev) => (prev + 1) % flatItems.length);
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (flatItems.length > 0) {
                setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
            }
        } else if (e.key === 'Enter' && flatItems[activeIndex]) {
            e.preventDefault();
            selectItem(flatItems[activeIndex]);
        }
    };

    if (!open) return null;

    let runningIdx = 0;

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 sm:pt-20 print:hidden"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Global workspace search"
                onKeyDown={handleKeyDown}
                className="w-full max-w-2xl rounded-2xl bg-white border border-emerald-100 shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
            >
                <div className="flex items-center gap-3 px-4 py-3.5 border-b border-emerald-100/90 bg-[#f7fcf8]">
                    {loading ? (
                        <Loader2 className="h-4.5 w-4.5 text-emerald-600 animate-spin shrink-0" />
                    ) : (
                        <Search className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                    )}
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={t('search.placeholder')}
                        className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label={t('table.clear')}
                            className="rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer shrink-0"
                        >
                            {t('table.clear')}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer shrink-0"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
                    {searchError && (
                        <div className="mx-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                            {searchError}
                        </div>
                    )}
                    {sections.map((section) => (
                        <div key={section.key}>
                            <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800/70">
                                {section.label}
                            </p>
                            <div className="space-y-0.5">
                                {section.items.map((item) => {
                                    const currentIdx = runningIdx++;
                                    const isHighlighted = currentIdx === activeIndex;
                                    const Icon = item.iconComponent || Search;

                                    return (
                                        <button
                                            key={item.id}
                                            ref={(el) => {
                                                itemRefs.current[currentIdx] = el;
                                            }}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(currentIdx)}
                                            onClick={() => selectItem(item)}
                                            className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                                                isHighlighted
                                                    ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200/80'
                                                    : 'text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                                <span
                                                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                                                        isHighlighted
                                                            ? 'bg-emerald-600 text-white'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    <Icon className="h-4 w-4" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                                                        {item.title}
                                                    </p>
                                                    {item.subtitle && (
                                                        <p className="text-[11px] text-slate-500 truncate">
                                                            {item.subtitle}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {item.badge && (
                                                    <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600 max-w-[130px] truncate">
                                                        {item.badge}
                                                    </span>
                                                )}
                                                {isHighlighted && (
                                                    <CornerDownLeft className="h-3.5 w-3.5 text-emerald-600" />
                                                )}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {!loading && flatItems.length === 0 && (
                        <EmptyState
                            icon={SearchX}
                            tone="amber"
                            compact
                            title={t('search.empty_title', { query: query.trim() })}
                            description={t('search.empty_desc')}
                            action={
                                query
                                    ? {
                                          label: t('search.clear'),
                                          icon: X,
                                          variant: 'outline',
                                          onClick: () => setQuery(''),
                                      }
                                    : null
                            }
                        />
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-slate-100 bg-slate-50/70 text-[11px] text-slate-500">
                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                                ↑↓
                            </kbd>
                            {t('search.hint_navigate')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                                Enter
                            </kbd>
                            {t('search.hint_open')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                                Esc
                            </kbd>
                            {t('search.hint_close')}
                        </span>
                    </div>
                    <span>
                        {query.trim().length < 2
                            ? t('search.min_chars')
                            : loading
                              ? t('search.searching')
                              : t('search.found_count', { count: flatItems.length })}
                    </span>
                </div>
            </div>
        </div>
    );
}
