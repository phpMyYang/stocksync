import '../css/app.css';
import '@/lib/echo';

import { createRoot } from 'react-dom/client';
import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { sileo } from 'sileo';
import LegalConsentModal from './components/legal/LegalConsentModal';
import GlobalLoadingManager from './components/ui/GlobalLoadingManager';
import MaintenanceRealtimeListener from './components/ui/MaintenanceRealtimeListener';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { ConfirmDialogProvider } from './components/ui/ConfirmationModal';
import { PreferencesProvider } from './contexts/PreferencesContext';

const appName = import.meta.env.VITE_APP_NAME || 'StockSync';

router.on('invalid', (event) => {
    const status = event?.detail?.response?.status;

    if (status === 401) {
        event.preventDefault();
        sileo.warning({
            title: 'Session Expired',
            description: 'Please sign in again to continue.',
        });
        window.location.replace('/login');
        return;
    }

    if (status === 419) {
        event.preventDefault();
        sileo.warning({
            title: 'Page Expired',
            description: 'Your security token expired. Refreshing page...',
        });
        window.location.reload();
        return;
    }

    if (status === 429) {
        event.preventDefault();
        sileo.warning({
            title: 'Too Many Requests',
            description: 'Please wait a few seconds before trying again.',
        });
        return;
    }

    if (status === 503) {
        event.preventDefault();
        window.location.reload();
        return;
    }

    if (status >= 500 && !import.meta.env.DEV) {
        event.preventDefault();
        sileo.error({
            title: 'Server Error',
            description: 'Something went wrong on our end. Please try again shortly.',
        });
    }
});

router.on('exception', (event) => {
    if (event?.detail?.exception?.code === 'ERR_CANCELED') {
        return;
    }

    sileo.error({
        title: 'Connection Error',
        description: 'Unable to reach StockSync right now. Check your network and try again.',
    });
});

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(`./pages/${name}.jsx`, import.meta.glob('./pages/**/*.jsx')),
    setup({ el, App, props }) {
        const schoolName = props.initialPage?.props?.schoolName || 'StockSync Academy';
        const schoolLogo = props.initialPage?.props?.schoolLogo || null;
        const userRole = props.initialPage?.props?.auth?.user?.role;
        const dashboardHref =
            userRole === 'admin'
                ? '/admin/dashboard'
                : userRole === 'head'
                  ? '/head/dashboard'
                  : userRole === 'staff'
                    ? '/staff/dashboard'
                    : null;

        createRoot(el).render(
            <ErrorBoundary
                variant="fullscreen"
                schoolName={schoolName}
                schoolLogo={schoolLogo}
                dashboardHref={dashboardHref}
            >
                <PreferencesProvider>
                    <ConfirmDialogProvider>
                        <App {...props} />
                        <GlobalLoadingManager schoolName={schoolName} />
                        <MaintenanceRealtimeListener initialPage={props.initialPage} />
                        <LegalConsentModal schoolName={schoolName} />
                    </ConfirmDialogProvider>
                </PreferencesProvider>
            </ErrorBoundary>
        );
    },
    progress: {
        color: '#15803d',
    },
});
