import { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';
import { BookOpen, ChevronsUpDown, KeyRound, LogOut, User } from 'lucide-react';

const ROLE_LABELS = {
    admin: 'System Admin',
    head: 'Operations Head',
    staff: 'Staff',
};

function getInitials(name = '') {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'U';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function SidebarUserMenu({ user, currentUrl = '', collapsed = false, onNavigate }) {
    const [open, setOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);

    useEffect(() => {
        setAvatarFailed(false);
    }, [user?.avatar]);
    const menuRef = useRef(null);
    const confirm = useConfirm();
    const { t } = usePreferences();

    useEffect(() => {
        if (!open) return;

        const handleOutside = (e) => {
            if (!menuRef.current?.contains(e.target)) {
                setOpen(false);
            }
        };

        const handleKey = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleKey);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleKey);
        };
    }, [open]);

    if (!user) return null;

    const roleLabel =
        t(`role.${user.role}`) !== `role.${user.role}`
            ? t(`role.${user.role}`)
            : ROLE_LABELS[user.role] || user.role || 'User';
    const isActive = (href) =>
        currentUrl === href ||
        currentUrl.startsWith(`${href}?`) ||
        currentUrl.startsWith(`${href}/`);

    const handleLogout = async () => {
        setOpen(false);
        const ok = await confirm({
            title: t('logout.title'),
            message: t('logout.message'),
            confirmLabel: t('logout.confirm'),
            tone: 'rose',
            details: [
                { label: t('logout.account'), value: user.name },
                { label: t('logout.role'), value: roleLabel },
            ],
        });
        if (!ok) return;
        onNavigate?.();
        router.post('/logout');
    };

    const handleLinkClick = () => {
        setOpen(false);
        onNavigate?.();
    };

    return (
        <div ref={menuRef} className="relative pt-3 border-t border-emerald-100">
            {open && (
                <div
                    role="menu"
                    className={`absolute rounded-xl border border-emerald-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-40 ${
                        collapsed
                            ? 'bottom-0 left-full ml-3 w-56'
                            : 'bottom-full left-0 right-0 mb-2'
                    }`}
                >
                    <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                        <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>

                    <Link
                        href="/settings/profile"
                        role="menuitem"
                        onClick={handleLinkClick}
                        className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                            isActive('/settings/profile')
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                        }`}
                    >
                        <User className="h-3.5 w-3.5 shrink-0" />
                        {t('menu.profile')}
                    </Link>

                    <Link
                        href="/settings/password"
                        role="menuitem"
                        onClick={handleLinkClick}
                        className={`mt-0.5 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                            isActive('/settings/password')
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                        }`}
                    >
                        <KeyRound className="h-3.5 w-3.5 shrink-0" />
                        {t('menu.password')}
                    </Link>

                    <Link
                        href="/help-center"
                        role="menuitem"
                        onClick={handleLinkClick}
                        className={`mt-0.5 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                            isActive('/help-center')
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
                        }`}
                    >
                        <BookOpen className="h-3.5 w-3.5 shrink-0" />
                        {t('menu.help')}
                    </Link>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                    >
                        <LogOut className="h-3.5 w-3.5 shrink-0" />
                        {t('menu.sign_out')}
                    </button>
                </div>
            )}

            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                title={collapsed ? `${user.name} (${roleLabel})` : undefined}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full flex items-center rounded-xl border transition cursor-pointer ${
                    collapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2.5 py-2 text-left'
                } ${
                    open
                        ? 'border-emerald-300 bg-emerald-50/70 ring-2 ring-emerald-100'
                        : 'border-emerald-100/80 bg-[#f4faf5]/60 hover:border-emerald-200 hover:bg-emerald-50/60'
                }`}
            >
                {user.avatar && !avatarFailed ? (
                    <img
                        src={`/media/avatar?v=${encodeURIComponent(user.avatar)}`}
                        alt={user.name}
                        onError={() => setAvatarFailed(true)}
                        className="h-9 w-9 rounded-full object-cover border border-emerald-200 bg-white shrink-0"
                    />
                ) : (
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0">
                        {getInitials(user.name)}
                    </span>
                )}

                {!collapsed && (
                    <>
                        <div className="min-w-0 flex-1 leading-tight">
                            <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                            <p className="text-[11px] font-medium text-emerald-700 truncate mt-0.5">
                                {roleLabel}
                            </p>
                        </div>

                        <ChevronsUpDown className="h-4 w-4 text-slate-400 shrink-0" />
                    </>
                )}
            </button>
        </div>
    );
}
