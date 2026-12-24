import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { sileo, Toaster } from 'sileo';
import { usePreferences } from '../contexts/PreferencesContext';

export default function FlashToaster() {
    const { flash } = usePage().props;
    const { resolvedTheme, t } = usePreferences();

    useEffect(() => {
        if (!flash) return;
        if (flash.success) sileo.success({ title: t('toast.success'), description: flash.success });
        if (flash.error) sileo.error({ title: t('toast.error'), description: flash.error });
        if (flash.warning) sileo.warning({ title: t('toast.warning'), description: flash.warning });
        if (flash.info) sileo.info({ title: t('toast.info'), description: flash.info });
    }, [flash, t]);

    useEffect(() => {
        const clearOnPrint = () => {
            sileo.clear?.();
        };
        window.addEventListener('beforeprint', clearOnPrint);
        return () => window.removeEventListener('beforeprint', clearOnPrint);
    }, []);

    return (
        <div className="print:hidden">
            <Toaster position="top-right" theme={resolvedTheme} />
        </div>
    );
}
