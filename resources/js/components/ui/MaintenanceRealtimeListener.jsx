import { useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import { sileo } from 'sileo';
import { echo } from '../../lib/echo';
import { usePreferences } from '../../contexts/PreferencesContext';

const EXEMPT_PREFIXES = [
    '/login',
    '/logout',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/email/verification-notification',
    '/up',
    '/_preview/',
];

function isExemptPath(pathname) {
    return EXEMPT_PREFIXES.some(
        (prefix) =>
            pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname.startsWith(prefix)
    );
}

export default function MaintenanceRealtimeListener({ initialPage = null }) {
    const pageRef = useRef(initialPage);
    const reloadingRef = useRef(false);
    const { t } = usePreferences();
    const tRef = useRef(t);

    useEffect(() => {
        tRef.current = t;
    }, [t]);

    useEffect(() => {
        const unsubscribe = router.on('navigate', (event) => {
            if (event?.detail?.page) {
                pageRef.current = event.detail.page;
            }
            reloadingRef.current = false;
        });

        return () => {
            if (typeof unsubscribe === 'function') {
                unsubscribe();
            }
        };
    }, []);

    useEffect(() => {
        if (!echo || typeof window === 'undefined') {
            return undefined;
        }

        const channelName = 'system.status';
        const channel = echo.channel(channelName);

        const handleMaintenanceUpdate = (event) => {
            const enabled = Boolean(event?.enabled);
            const message = typeof event?.message === 'string' ? event.message : '';
            const pathname = window.location.pathname || '/';
            const currentPage = pageRef.current;
            const role = currentPage?.props?.auth?.user?.role || null;
            const onMaintenanceScreen =
                currentPage?.component === 'ErrorPage' &&
                Number(currentPage?.props?.status) === 503;

            // Never interrupt local preview pages or auth screens (keeps Admin sign-in reachable)
            if (isExemptPath(pathname)) {
                return;
            }

            // Admin bypasses maintenance mode; softly sync another open Admin dashboard tab
            if (role === 'admin') {
                if (pathname.startsWith('/admin/dashboard')) {
                    router.reload({ preserveScroll: true, preserveState: true });
                }
                return;
            }

            if (enabled) {
                // Already viewing the 503 Maintenance page -> update notice text live
                if (onMaintenanceScreen) {
                    if (message) {
                        window.dispatchEvent(
                            new CustomEvent('stocksync:maintenance-message-updated', {
                                detail: { message },
                            })
                        );
                    }
                    return;
                }

                if (reloadingRef.current) return;
                reloadingRef.current = true;

                sileo.warning({
                    title: tRef.current('error.realtime_maint_on_title'),
                    description: message || tRef.current('error.realtime_maint_on_desc'),
                });

                setTimeout(() => {
                    window.location.reload();
                }, 450);
                return;
            }

            // Maintenance turned OFF -> auto-restore anyone currently on the 503 screen
            if (onMaintenanceScreen && !reloadingRef.current) {
                reloadingRef.current = true;

                sileo.success({
                    title: tRef.current('error.realtime_maint_off_title'),
                    description: tRef.current('error.realtime_maint_off_desc'),
                });

                setTimeout(() => {
                    window.location.reload();
                }, 450);
            }
        };

        channel.listen('.maintenance.updated', handleMaintenanceUpdate);

        return () => {
            try {
                channel.stopListening('.maintenance.updated', handleMaintenanceUpdate);
                echo.leaveChannel(channelName);
            } catch {
                // Ignore cleanup errors during disconnect
            }
        };
    }, []);

    return null;
}
