import { useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';

export default function TurnstileWidget({ onVerify, resetKey = 0 }) {
    const { turnstileSiteKey } = usePage().props;
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);
    const onVerifyRef = useRef(onVerify);

    useEffect(() => {
        onVerifyRef.current = onVerify;
    }, [onVerify]);

    useEffect(() => {
        if (!turnstileSiteKey || !containerRef.current) {
            return undefined;
        }

        const renderWidget = () => {
            if (!window.turnstile || !containerRef.current || widgetIdRef.current !== null) {
                return;
            }

            widgetIdRef.current = window.turnstile.render(containerRef.current, {
                sitekey: turnstileSiteKey,
                theme: 'light',
                size: 'flexible',
                callback: (token) => onVerifyRef.current?.(token),
                'expired-callback': () => onVerifyRef.current?.(''),
                'error-callback': () => onVerifyRef.current?.(''),
            });
        };

        if (window.turnstile) {
            renderWidget();
        } else {
            const scriptId = 'cf-turnstile-script';
            let script = document.getElementById(scriptId);

            if (!script) {
                script = document.createElement('script');
                script.id = scriptId;
                script.src =
                    'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                script.async = true;
                script.defer = true;
                script.addEventListener('load', renderWidget);
                document.head.appendChild(script);
            } else {
                script.addEventListener('load', renderWidget);
            }
        }

        return () => {
            const existingScript = document.getElementById('cf-turnstile-script');
            if (existingScript) {
                existingScript.removeEventListener('load', renderWidget);
            }
            if (window.turnstile && widgetIdRef.current !== null) {
                try {
                    window.turnstile.remove(widgetIdRef.current);
                } catch {
                    // Ignore unmount cleanup errors
                }
                widgetIdRef.current = null;
            }
        };
    }, [turnstileSiteKey]);

    useEffect(() => {
        if (resetKey > 0 && window.turnstile && widgetIdRef.current !== null) {
            try {
                window.turnstile.reset(widgetIdRef.current);
                onVerifyRef.current?.('');
            } catch {
                // Ignore reset errors
            }
        }
    }, [resetKey]);

    if (!turnstileSiteKey) {
        return (
            <div className="rounded-lg border border-dashed border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[11px] text-emerald-800">
                Security captcha in local bypass mode. Set{' '}
                <code className="font-mono font-semibold">TURNSTILE_SITE_KEY</code> &amp;{' '}
                <code className="font-mono font-semibold">TURNSTILE_SECRET_KEY</code> in{' '}
                <code className="font-mono font-semibold">.env</code> to enforce Cloudflare
                Turnstile.
            </div>
        );
    }

    return <div ref={containerRef} className="my-2 w-full min-h-[65px] overflow-hidden" />;
}
