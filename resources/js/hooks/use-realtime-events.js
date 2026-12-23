import { useEffect } from 'react';
import { router } from '@inertiajs/react';
import { sileo } from 'sileo';
import { echo } from '../lib/echo';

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
                router.reload({ preserveScroll: true, preserveState: true });
            });
        } else if (user.role === 'staff') {
            roleChannel = `staff.user.${user.id}`;
            echo.private(roleChannel).listen('.staff.alert', (event) => {
                showToast(event.severity, event.title, event.message);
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
