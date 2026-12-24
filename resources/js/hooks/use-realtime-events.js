import { useEffect } from 'react';
import { router } from '@inertiajs/react';
import { sileo } from 'sileo';
import { echo } from '../lib/echo';

const STAFF_ROUTE_PERMISSIONS = [
    { prefix: '/staff/pos', keys: ['can_access_pos'] },
    { prefix: '/staff/stock-in', keys: ['can_stock_in'] },
    {
        prefix: '/staff/requisitions',
        keys: ['can_release_dept_requisitions', 'can_encode_dept_requisitions'],
    },
    { prefix: '/staff/free-supplies', keys: ['can_release_free_supplies'] },
];

function isCurrentStaffRouteRevoked(permissions) {
    if (!permissions || typeof window === 'undefined') return false;
    const pathname = window.location.pathname;
    const matched = STAFF_ROUTE_PERMISSIONS.find(
        (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`)
    );
    if (!matched) return false;
    return !matched.keys.some((key) => Boolean(permissions[key]));
}

function showToast(severity, title, description) {
    const payload = { title: title || 'Live Update', description: description || '' };

    if (severity === 'warning') {
        sileo.warning(payload);
    } else if (severity === 'error') {
        sileo.error(payload);
    } else if (severity === 'success') {
        sileo.success(payload);
    } else {
        sileo.info(payload);
    }
}

export function useRealtimeEvents(user) {
    useEffect(() => {
        if (!echo || !user?.id || !user?.role) {
            return undefined;
        }

        let roleChannel = null;
        let redirecting = false;
        const sessionChannel = `user.session.${user.id}`;

        echo.private(sessionChannel).listen('.session.revoked', (event) => {
            if (redirecting) return;
            redirecting = true;

            sileo.warning({
                title: 'Session Ended',
                description:
                    event?.reason ||
                    'Your session has ended for security reasons. Redirecting to login...',
            });

            setTimeout(() => {
                window.location.replace('/login');
            }, 900);
        });

        if (user.role === 'head') {
            roleChannel = 'head.operations';
            echo.private(roleChannel).listen('.operation.alert', (event) => {
                showToast(event.severity, event.title, event.message);
                window.dispatchEvent(
                    new CustomEvent('stocksync:notifications-sync', {
                        detail: { suppressToast: true },
                    })
                );
                router.reload({ preserveScroll: true, preserveState: true });
            });
        } else if (user.role === 'staff') {
            roleChannel = `staff.user.${user.id}`;
            echo.private(roleChannel).listen('.staff.alert', (event) => {
                if (
                    event?.type === 'permissions.updated' &&
                    isCurrentStaffRouteRevoked(event?.meta?.permissions)
                ) {
                    showToast(
                        'warning',
                        event.title || 'Module Access Revoked',
                        'Access to this module was disabled. Returning to your dashboard.'
                    );
                    window.dispatchEvent(
                        new CustomEvent('stocksync:notifications-sync', {
                            detail: { suppressToast: true },
                        })
                    );
                    router.visit('/staff/dashboard', { replace: true });
                    return;
                }

                showToast(event.severity, event.title, event.message);
                window.dispatchEvent(
                    new CustomEvent('stocksync:notifications-sync', {
                        detail: { suppressToast: true },
                    })
                );
                router.reload({ preserveScroll: true, preserveState: true });
            });
        }

        return () => {
            try {
                echo.leave(sessionChannel);
            } catch {
                // Ignore disconnect cleanup errors
            }
            if (roleChannel) {
                try {
                    echo.leave(roleChannel);
                } catch {
                    // Ignore disconnect cleanup errors
                }
            }
        };
    }, [user?.id, user?.role]);
}
