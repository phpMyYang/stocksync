import '../css/app.css';
import '@/lib/echo';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import LegalConsentModal from './components/legal/LegalConsentModal';
import GlobalLoadingManager from './components/ui/GlobalLoadingManager';
import { ConfirmDialogProvider } from './components/ui/ConfirmationModal';
import { PreferencesProvider } from './contexts/PreferencesContext';

const appName = import.meta.env.VITE_APP_NAME || 'StockSync';

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: (name) =>
        resolvePageComponent(`./pages/${name}.jsx`, import.meta.glob('./pages/**/*.jsx')),
    setup({ el, App, props }) {
        const schoolName = props.initialPage?.props?.schoolName || 'StockSync Academy';

        createRoot(el).render(
            <PreferencesProvider>
                <ConfirmDialogProvider>
                    <App {...props} />
                    <GlobalLoadingManager schoolName={schoolName} />
                    <LegalConsentModal schoolName={schoolName} />
                </ConfirmDialogProvider>
            </PreferencesProvider>
        );
    },
    progress: {
        color: '#15803d',
    },
});
