import { useEffect, useRef } from 'react';
import { usePage } from '@inertiajs/react';

export default function TurnstileWidget({ onVerify }) {
    const { turnstileSiteKey } = usePage().props;
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);

    useEffect(() => {
        if (!turnstileSiteKey || !containerRef.current) {
            return;
        }

        const renderWidget = () => {
            if (!window.turnstile || !containerRef.current || widgetIdRef.current !== null) {
                return;
            }

            widgetIdRef.current = window.turnstile.render(containerRef.current, {
                sitekey: turnstileSiteKey,
                theme: 'light',
                callback: (token) => onVerify?.(token),
                'expired-callback': () => onVerify?.(''),
                'error-callback': () => onVerify?.(''),
            });
        };

        if (window.turnstile) {
            renderWidget();
            return;
        }

        const scriptId = 'cf-turnstile-script';
        let script = document.getElementById(scriptId);

        if (!script) {
            script = document.createElement('script');
            script.id = scriptId;
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.onload = renderWidget;
            document.head.appendChild(script);
        } else {
            script.addEventListener('load', renderWidget);
        }

        return () => {
            if (script) {
                script.removeEventListener('load', renderWidget);
            }
            if (window.turnstile && widgetIdRef.current !== null) {
                try {
                    window.turnstile.remove(widgetIdRef.current);
                } catch {
                    // Ignore cleanup errors on unmount
                }
                widgetIdRef.current = null;
            }
        };
    }, [turnstileSiteKey, onVerify]);

    if (!turnstileSiteKey) {
        return (
            <div className="rounded-lg border border-dashed border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs text-emerald-800">
                Turnstile dev bypass active (set{' '}
                <code className="font-mono">TURNSTILE_SITE_KEY</code> &amp;{' '}
                <code className="font-mono">TURNSTILE_SECRET_KEY</code> in{' '}
                <code className="font-mono">.env</code> to enforce challenge).
            </div>
        );
    }

    return <div ref={containerRef} className="my-2 flex justify-center" />;
}
