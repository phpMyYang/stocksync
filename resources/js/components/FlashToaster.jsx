import { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { sileo, Toaster } from 'sileo';

export default function FlashToaster() {
    const { flash } = usePage().props;

    useEffect(() => {
        if (!flash) return;
        if (flash.success) sileo.success({ title: 'Success', description: flash.success });
        if (flash.error) sileo.error({ title: 'Error', description: flash.error });
        if (flash.warning) sileo.warning({ title: 'Notice', description: flash.warning });
        if (flash.info) sileo.info({ title: 'Info', description: flash.info });
    }, [flash]);

    return <Toaster position="top-right" theme="light" />;
}
