import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { usePreferences } from '../../contexts/PreferencesContext';

const CANVAS_W = 420;
const CANVAS_H = 140;

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = c & 1 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : c >>> 1;
        }
        table[n] = c >>> 0;
    }
    return table;
})();

function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes) {
    let s1 = 1;
    let s2 = 0;
    for (let i = 0; i < bytes.length; i++) {
        s1 = (s1 + bytes[i]) % 65521;
        s2 = (s2 + s1) % 65521;
    }
    return ((s2 << 16) | s1) >>> 0;
}

function writeU32BE(buf, offset, val) {
    buf[offset] = (val >>> 24) & 0xff;
    buf[offset + 1] = (val >>> 16) & 0xff;
    buf[offset + 2] = (val >>> 8) & 0xff;
    buf[offset + 3] = val & 0xff;
}

function makePngChunk(typeStr, data) {
    const chunk = new Uint8Array(12 + data.length);
    writeU32BE(chunk, 0, data.length);
    for (let i = 0; i < 4; i++) {
        chunk[4 + i] = typeStr.charCodeAt(i);
    }
    chunk.set(data, 8);
    const crcVal = crc32(chunk.subarray(4, 8 + data.length));
    writeU32BE(chunk, 8 + data.length, crcVal);
    return chunk;
}

function drawAntiAliasedSegment(pixels, x0, y0, x1, y1, radius = 1.35) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist * 2));
    const rCeil = Math.ceil(radius) + 1;

    for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const cx = x0 + dx * t;
        const cy = y0 + dy * t;
        const ix0 = Math.max(0, Math.floor(cx) - rCeil);
        const ix1 = Math.min(CANVAS_W - 1, Math.ceil(cx) + rCeil);
        const iy0 = Math.max(0, Math.floor(cy) - rCeil);
        const iy1 = Math.min(CANVAS_H - 1, Math.ceil(cy) + rCeil);

        for (let py = iy0; py <= iy1; py++) {
            const rowOffset = py * CANVAS_W;
            const dyP = py - cy;
            for (let px = ix0; px <= ix1; px++) {
                const d = Math.hypot(px - cx, dyP);
                if (d < radius + 0.8) {
                    const alpha = Math.max(0, Math.min(1, (radius + 0.8 - d) / 1.1));
                    const val = Math.round(255 - alpha * 240);
                    const idx = rowOffset + px;
                    if (val < pixels[idx]) {
                        pixels[idx] = val;
                    }
                }
            }
        }
    }
}

function encodeStrokesToPngDataUri(strokes) {
    const pixels = new Uint8Array(CANVAS_W * CANVAS_H);
    pixels.fill(255);

    for (const stroke of strokes) {
        if (!stroke || stroke.length === 0) continue;
        if (stroke.length === 1) {
            const p = stroke[0];
            drawAntiAliasedSegment(pixels, p.x, p.y, p.x + 0.1, p.y + 0.1);
            continue;
        }
        for (let i = 1; i < stroke.length; i++) {
            drawAntiAliasedSegment(
                pixels,
                stroke[i - 1].x,
                stroke[i - 1].y,
                stroke[i].x,
                stroke[i].y
            );
        }
    }

    const rowBytes = CANVAS_W + 1;
    const raw = new Uint8Array(rowBytes * CANVAS_H);
    for (let y = 0; y < CANVAS_H; y++) {
        const dst = y * rowBytes;
        raw[dst] = 0;
        raw.set(pixels.subarray(y * CANVAS_W, (y + 1) * CANVAS_W), dst + 1);
    }

    // Single stored DEFLATE block inside zlib stream (raw.length = 58,940 <= 65,535)
    const len = raw.length;
    const nlen = ~len & 0xffff;
    const zlib = new Uint8Array(2 + 5 + len + 4);
    zlib[0] = 0x78;
    zlib[1] = 0x01;
    zlib[2] = 0x01;
    zlib[3] = len & 0xff;
    zlib[4] = (len >>> 8) & 0xff;
    zlib[5] = nlen & 0xff;
    zlib[6] = (nlen >>> 8) & 0xff;
    zlib.set(raw, 7);
    writeU32BE(zlib, 7 + len, adler32(raw));

    const ihdrData = new Uint8Array(13);
    writeU32BE(ihdrData, 0, CANVAS_W);
    writeU32BE(ihdrData, 4, CANVAS_H);
    ihdrData[8] = 8; // 8-bit depth
    ihdrData[9] = 0; // Grayscale
    ihdrData[10] = 0;
    ihdrData[11] = 0;
    ihdrData[12] = 0;

    const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdr = makePngChunk('IHDR', ihdrData);
    const idat = makePngChunk('IDAT', zlib);
    const iend = makePngChunk('IEND', new Uint8Array(0));

    const png = new Uint8Array(sig.length + ihdr.length + idat.length + iend.length);
    let offset = 0;
    png.set(sig, offset);
    offset += sig.length;
    png.set(ihdr, offset);
    offset += ihdr.length;
    png.set(idat, offset);
    offset += idat.length;
    png.set(iend, offset);

    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < png.length; i += chunkSize) {
        binary += String.fromCharCode(...png.subarray(i, i + chunkSize));
    }
    return `data:image/png;base64,${btoa(binary)}`;
}

export default function SignaturePad({ onChange }) {
    const { t } = usePreferences();
    const canvasRef = useRef(null);
    const drawingRef = useRef(false);
    const strokesRef = useRef([]);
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
        strokesRef.current.push([pt]);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
        ctx.stroke();
        if (!hasInk) setHasInk(true);
    };

    const draw = (e) => {
        if (!drawingRef.current) return;
        const ctx = canvasRef.current.getContext('2d');
        const pt = getPoint(e);
        const current = strokesRef.current[strokesRef.current.length - 1];
        if (current) current.push(pt);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        if (!hasInk) setHasInk(true);
    };

    const endDraw = () => {
        if (!drawingRef.current) return;
        drawingRef.current = false;
        if (strokesRef.current.length === 0) return;
        onChange?.(encodeStrokesToPngDataUri(strokesRef.current));
    };

    const clear = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        strokesRef.current = [];
        setHasInk(false);
        onChange?.('');
    };

    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">{t('sig.title')}</span>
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
                width={CANVAS_W}
                height={CANVAS_H}
                onPointerDown={startDraw}
                onPointerMove={draw}
                onPointerUp={endDraw}
                onPointerLeave={endDraw}
                className="w-full h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white touch-none cursor-crosshair"
            />
            <p className="text-[11px] text-slate-400">
                {hasInk ? t('sig.captured') : t('sig.hint')}
            </p>
        </div>
    );
}
