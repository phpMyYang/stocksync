export const STAFF_ROUTE_PERMISSIONS = [
    { prefix: '/staff/pos', keys: ['can_access_pos'] },
    { prefix: '/staff/stock-in', keys: ['can_stock_in'] },
    {
        prefix: '/staff/requisitions',
        keys: ['can_release_dept_requisitions', 'can_encode_dept_requisitions'],
    },
    { prefix: '/staff/free-supplies', keys: ['can_release_free_supplies'] },
];

export function canStaffAccessHref(role, permissions, href) {
    if (role !== 'staff' || !href) return true;
    const pathname = String(href).split('?')[0];
    const matched = STAFF_ROUTE_PERMISSIONS.find(
        (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
    );
    if (!matched) return true;
    return matched.keys.some((key) => Boolean(permissions?.[key]));
}

export function canRoleAccessHref(role, permissions, href) {
    if (!role || !href) return false;
    const pathname = String(href).split('?')[0];

    if (pathname === '/admin' || pathname.startsWith('/admin/')) {
        return role === 'admin';
    }
    if (pathname === '/head' || pathname.startsWith('/head/')) {
        return role === 'head';
    }
    if (pathname === '/staff' || pathname.startsWith('/staff/')) {
        return role === 'staff' && canStaffAccessHref(role, permissions, pathname);
    }

    return (
        pathname === '/notifications' ||
        pathname === '/help-center' ||
        pathname.startsWith('/settings/')
    );
}
