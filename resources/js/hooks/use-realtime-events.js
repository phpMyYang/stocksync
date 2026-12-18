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

        let channelName = null;

        if (user.role === 'head') {
            channelName = 'head.operations';
            echo.private(channelName).listen('.operation.alert', (event) => {
                showToast(event.severity, event.title, event.message);
                router.reload({ preserveScroll: true, preserveState: true });
            });
        } else if (user.role === 'staff') {
            channelName = `staff.user.${user.id}`;
            echo.private(channelName).listen('.staff.alert', (event) => {
                showToast(event.severity, event.title, event.message);
                router.reload({ preserveScroll: true, preserveState: true });
            });
        }

        return () => {
            if (channelName) {
                try {
                    echo.leave(channelName);
                } catch {
                    // Ignore disconnect cleanup errors
                }
            }
        };
    }, [user?.id, user?.role]);
}
