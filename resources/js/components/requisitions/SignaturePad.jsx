import { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

const LOGICAL_WIDTH = 420;
const LOGICAL_HEIGHT = 140;
const SCALE = 2;

export default function SignaturePad({ onChange, required = false }) {
    const { t } = usePreferences();
    const canvasRef = useRef(null);
    const ctxRef = useRef(null);
    const drawingRef = useRef(false);
    const lastPointRef = useRef(null);
    const hasInkRef = useRef(false);
    const [hasInk, setHasInk] = useState(false);

    const initCanvas = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return null;

        // willReadFrequently forces CPU 2D software rasterizer, preventing Linux/Chromium GPU vertical stripe artifacts
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.scale(SCALE, SCALE);
        ctx.strokeStyle = '#0f172a';
        ctx.fillStyle = '#0f172a';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.miterLimit = 2;

        ctxRef.current = ctx;
        return ctx;
    }, []);

    useEffect(() => {
        initCanvas();
    }, [initCanvas]);

    const getPoint = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        return {
            x: ((e.clientX - rect.left) / rect.width) * LOGICAL_WIDTH,
            y: ((e.clientY - rect.top) / rect.height) * LOGICAL_HEIGHT,
        };
    };

    const startDraw = (e) => {
        e.preventDefault();
        const ctx = ctxRef.current || initCanvas();
        if (!ctx) return;

        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
            // Ignore pointer capture errors on synthetic events
        }

        const pt = getPoint(e);
        drawingRef.current = true;
        lastPointRef.current = pt;

        // Render initial ink dot for taps / sharp stroke starts
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.2, 0, Math.PI * 2);
        ctx.fill();

        if (!hasInkRef.current) {
            hasInkRef.current = true;
            setHasInk(true);
        }
    };

    const draw = (e) => {
        if (!drawingRef.current || !lastPointRef.current) return;
        e.preventDefault();
        const ctx = ctxRef.current;
        if (!ctx) return;

        const pt = getPoint(e);
        const last = lastPointRef.current;

        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();

        lastPointRef.current = pt;
    };

    const endDraw = (e) => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        lastPointRef.current = null;

        try {
            if (e?.pointerId !== undefined && e.currentTarget?.hasPointerCapture?.(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
        } catch {
            // Ignore release errors
        }

        const canvas = canvasRef.current;
        if (canvas && hasInkRef.current) {
            onChange?.(canvas.toDataURL('image/png'));
        }
    };

    const clear = () => {
        drawingRef.current = false;
        lastPointRef.current = null;
        hasInkRef.current = false;
        initCanvas();
        setHasInk(false);
        onChange?.('');
    };

    return (
        <div className="relative space-y-1.5">
            <input
                type="text"
                tabIndex={-1}
                aria-hidden="true"
                required={required}
                value={hasInk ? 'signed' : ''}
                onChange={() => {}}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-px w-full opacity-0"
            />
            <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                    {t('sig.title')}
                    {required && (
                        <span className="text-rose-500 font-bold leading-none" aria-hidden="true">
                            *
                        </span>
                    )}
                </span>
                <button
                    type="button"
                    onClick={clear}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                    <RotateCcw className="h-3 w-3" />
                    {t('sig.clear')}
                </button>
            </div>
            <canvas
                ref={canvasRef}
                width={LOGICAL_WIDTH * SCALE}
                height={LOGICAL_HEIGHT * SCALE}
                style={{ backgroundColor: '#ffffff' }}
                onPointerDown={startDraw}
                onPointerMove={draw}
                onPointerUp={endDraw}
                onPointerCancel={endDraw}
                className="w-full h-36 rounded-lg border-2 border-dashed border-slate-300 touch-none select-none cursor-crosshair block"
            />
            <p className="text-[11px] text-slate-400">
                {hasInk ? t('sig.captured') : t('sig.hint')}
            </p>
        </div>
    );
}
