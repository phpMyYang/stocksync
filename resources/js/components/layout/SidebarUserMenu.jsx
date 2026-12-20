import { useEffect, useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { ChevronsUpDown, KeyRound, LogOut, User } from 'lucide-react';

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

export default function SidebarUserMenu({ user, currentUrl = '', onNavigate }) {
    const [open, setOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const menuRef = useRef(null);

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

    const roleLabel = ROLE_LABELS[user.role] || user.role || 'User';
    const isActive = (href) =>
        currentUrl === href ||
        currentUrl.startsWith(`${href}?`) ||
        currentUrl.startsWith(`${href}/`);

    const handleLogout = () => {
        setOpen(false);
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
                    className="absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-emerald-100 bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 z-40"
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
                        Profile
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
                        Change Password
                    </Link>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition cursor-pointer"
                    >
                        <LogOut className="h-3.5 w-3.5 shrink-0" />
                        Sign Out
                    </button>
                </div>
            )}

            <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((prev) => !prev)}
                className={`w-full flex items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                    open
                        ? 'border-emerald-300 bg-emerald-50/70 ring-2 ring-emerald-100'
                        : 'border-emerald-100/80 bg-[#f4faf5]/60 hover:border-emerald-200 hover:bg-emerald-50/60'
                }`}
            >
                {user.avatar && !avatarFailed ? (
                    <img
                        src={`/storage/${user.avatar}`}
                        alt={user.name}
                        onError={() => setAvatarFailed(true)}
                        className="h-9 w-9 rounded-full object-cover border border-emerald-200 bg-white shrink-0"
                    />
                ) : (
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0">
                        {getInitials(user.name)}
                    </span>
                )}

                <div className="min-w-0 flex-1 leading-tight">
                    <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                    <p className="text-[11px] font-medium text-emerald-700 truncate mt-0.5">
                        {roleLabel}
                    </p>
                </div>

                <ChevronsUpDown className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
        </div>
    );
}
