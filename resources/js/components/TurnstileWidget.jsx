import { useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';

const TURNSTILE_MIN_WIDTH = 300;

export default function TurnstileWidget({ onVerify, resetKey = 0 }) {
    const { turnstileSiteKey } = usePage().props;
    const outerRef = useRef(null);
    const innerRef = useRef(null);
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);
    const onVerifyRef = useRef(onVerify);
    const [layout, setLayout] = useState({ scale: 1, height: null });

    useEffect(() => {
        onVerifyRef.current = onVerify;
    }, [onVerify]);

    useEffect(() => {
        if (!turnstileSiteKey || !outerRef.current) {
            return undefined;
        }

        const updateLayout = () => {
            const outerWidth = outerRef.current?.clientWidth || 0;
            if (!outerWidth) return;

            const safeWidth = Math.max(180, outerWidth - 2);
            const nextScale = safeWidth < TURNSTILE_MIN_WIDTH ? safeWidth / TURNSTILE_MIN_WIDTH : 1;
            const innerHeight = innerRef.current?.offsetHeight || 65;

            setLayout({
                scale: nextScale,
                height: nextScale < 1 ? Math.ceil(innerHeight * nextScale) : null,
            });
        };

        updateLayout();

        const observer = new ResizeObserver(updateLayout);
        observer.observe(outerRef.current);
        if (innerRef.current) {
            observer.observe(innerRef.current);
        }

        return () => observer.disconnect();
    }, [turnstileSiteKey]);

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

    const isScaled = layout.scale < 1;

    return (
        <div
            ref={outerRef}
            className="my-2 w-full"
            style={{
                height: isScaled && layout.height ? `${layout.height}px` : undefined,
                minHeight: isScaled ? undefined : '65px',
            }}
        >
            <div
                ref={innerRef}
                style={
                    isScaled
                        ? {
                              width: `${TURNSTILE_MIN_WIDTH}px`,
                              transform: `scale(${layout.scale})`,
                              transformOrigin: 'top left',
                          }
                        : { width: '100%' }
                }
            >
                <div ref={containerRef} className="w-full" />
            </div>
        </div>
    );
}
