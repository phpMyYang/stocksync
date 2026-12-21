import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

export default function SignaturePad({ onChange }) {
    const canvasRef = useRef(null);
    const drawingRef = useRef(false);
    const [hasInk, setHasInk] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }, []);

    const getPoint = (e) => {
        const canvas = canvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    };

    const startDraw = (e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drawingRef.current = true;
        const ctx = canvasRef.current.getContext('2d');
        const pt = getPoint(e);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
    };

    const draw = (e) => {
        if (!drawingRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        const pt = getPoint(e);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        if (!hasInk) setHasInk(true);
    };

    const endDraw = () => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        const dataUri = canvasRef.current.toDataURL('image/png');
        onChange?.(dataUri);
    };

    const clear = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        setHasInk(false);
        onChange?.('');
    };

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">
                    Receiver Digital Signature
                </span>
                <button
                    type="button"
                    onClick={clear}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                    <RotateCcw className="h-3 w-3" />
                    Clear Pad
                </button>
            </div>
            <canvas
                ref={canvasRef}
                width={420}
                height={140}
                onPointerDown={startDraw}
                onPointerMove={draw}
                onPointerUp={endDraw}
                onPointerLeave={endDraw}
                className="w-full h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
            />
            <p className="text-[11px] text-slate-400">
                {hasInk
                    ? 'Signature captured.'
                    : 'Sign inside the box using mouse, finger, or stylus.'}
            </p>
        </div>
    );
}
