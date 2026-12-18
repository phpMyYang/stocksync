const CODE128_PATTERNS = [
    '212222',
    '222122',
    '222221',
    '121223',
    '121322',
    '131222',
    '122213',
    '122312',
    '132212',
    '221213',
    '221312',
    '231212',
    '112232',
    '122132',
    '122231',
    '113222',
    '123122',
    '123221',
    '223211',
    '221132',
    '221231',
    '213212',
    '223112',
    '312131',
    '311222',
    '321122',
    '321221',
    '312212',
    '322112',
    '322211',
    '212123',
    '212321',
    '232121',
    '111323',
    '131123',
    '131321',
    '112313',
    '132113',
    '132311',
    '211313',
    '231113',
    '231311',
    '112133',
    '112331',
    '132131',
    '113123',
    '113321',
    '133121',
    '313121',
    '211331',
    '231131',
    '213113',
    '213311',
    '213131',
    '311123',
    '311321',
    '331121',
    '312113',
    '312311',
    '332111',
    '314111',
    '221411',
    '431111',
    '111224',
    '111422',
    '121124',
    '121421',
    '141122',
    '141221',
    '112214',
    '112412',
    '122114',
    '122411',
    '142112',
    '142211',
    '241211',
    '221114',
    '413111',
    '241112',
    '134111',
    '111242',
    '121142',
    '121241',
    '114212',
    '124112',
    '124211',
    '411212',
    '421112',
    '421211',
    '212141',
    '214121',
    '412121',
    '111143',
    '111341',
    '131141',
    '114113',
    '114311',
    '411113',
    '411311',
    '113141',
    '114131',
    '311141',
    '411131',
    '211412',
    '211214',
    '211232',
    '2331112',
];

function encodeCode128B(raw) {
    const text = String(raw || '').replace(/[^\x20-\x7E]/g, '');
    if (!text) return null;

    const codes = [104]; // Start Code B
    let checksum = 104;

    for (let i = 0; i < text.length; i++) {
        const val = text.charCodeAt(i) - 32;
        codes.push(val);
        checksum += val * (i + 1);
    }

    codes.push(checksum % 103);
    codes.push(106); // Stop

    const bars = [];
    let x = 10; // Left quiet zone

    for (const code of codes) {
        const pattern = CODE128_PATTERNS[code];
        for (let i = 0; i < pattern.length; i++) {
            const width = Number(pattern[i]);
            if (i % 2 === 0) {
                bars.push({ x, width });
            }
            x += width;
        }
    }

    return { bars, totalWidth: x + 10, text };
}

export default function BarcodeSvg({ value, height = 46, className = 'w-full h-12' }) {
    const encoded = encodeCode128B(value);
    if (!encoded) {
        return <div className="text-[10px] text-slate-400 italic">No barcode</div>;
    }

    return (
        <div className="flex flex-col items-center">
            <svg
                viewBox={`0 0 ${encoded.totalWidth} ${height}`}
                preserveAspectRatio="none"
                className={className}
                role="img"
                aria-label={`Barcode ${encoded.text}`}
            >
                <rect x="0" y="0" width={encoded.totalWidth} height={height} fill="#ffffff" />
                {encoded.bars.map((bar, idx) => (
                    <rect
                        key={idx}
                        x={bar.x}
                        y="0"
                        width={bar.width}
                        height={height}
                        fill="#0f172a"
                    />
                ))}
            </svg>
            <span className="font-mono text-[10px] tracking-widest text-slate-700 mt-1">
                {encoded.text}
            </span>
        </div>
    );
}
