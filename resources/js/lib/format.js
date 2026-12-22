const currencyFormatter = new Intl.NumberFormat('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 2,
});

function toSafeNumber(value) {
    const num = Number(value ?? 0);
    return Number.isFinite(num) ? num : 0;
}

export function formatCurrency(value, symbol = '₱') {
    const num = toSafeNumber(value);
    const sign = num < 0 ? '-' : '';
    return `${sign}${symbol}${currencyFormatter.format(Math.abs(num))}`;
}

export function formatCompactCurrency(value, { threshold = 1_000_000, symbol = '₱' } = {}) {
    const num = toSafeNumber(value);
    if (Math.abs(num) >= threshold) {
        const sign = num < 0 ? '-' : '';
        return `${sign}${symbol}${compactFormatter.format(Math.abs(num))}`;
    }
    return formatCurrency(num, symbol);
}

export function formatNumber(value) {
    return integerFormatter.format(toSafeNumber(value));
}

export function formatCompactNumber(value, { threshold = 1_000_000 } = {}) {
    const num = toSafeNumber(value);
    if (Math.abs(num) >= threshold) {
        return compactFormatter.format(num);
    }
    return integerFormatter.format(num);
}

export function getAdaptiveValueClass(value) {
    const len = String(value ?? '').length;
    if (len >= 17) return 'text-base sm:text-lg';
    if (len >= 13) return 'text-lg sm:text-xl';
    if (len >= 10) return 'text-xl';
    return 'text-2xl';
}
