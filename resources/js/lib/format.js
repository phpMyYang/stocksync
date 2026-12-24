export const PH_TIMEZONE = 'Asia/Manila';
export const PH_TZ_LABEL = 'PST';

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

const phDateFormatter = new Intl.DateTimeFormat('en-PH', {
    timeZone: PH_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
});

const phDateTimeFormatter = new Intl.DateTimeFormat('en-PH', {
    timeZone: PH_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
});

const phDateTimeSecondsFormatter = new Intl.DateTimeFormat('en-PH', {
    timeZone: PH_TIMEZONE,
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
});

const phShortDateTimeFormatter = new Intl.DateTimeFormat('en-PH', {
    timeZone: PH_TIMEZONE,
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
});

const phTimeFormatter = new Intl.DateTimeFormat('en-PH', {
    timeZone: PH_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
});

const phTimeSecondsFormatter = new Intl.DateTimeFormat('en-PH', {
    timeZone: PH_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
});

const phIsoDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: PH_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

function toSafeNumber(value) {
    const num = Number(value ?? 0);
    return Number.isFinite(num) ? num : 0;
}

export function parsePhDate(value) {
    if (value === null || value === undefined || value === '') return null;
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const raw = String(value).trim();
    if (!raw) return null;

    // Pure YYYY-MM-DD date -> anchor at noon Manila to prevent day-shift
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        const d = new Date(`${raw}T12:00:00+08:00`);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    // Naive SQL/PHP datetime without TZ suffix -> interpret as Asia/Manila (+08:00)
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(raw)) {
        const d = new Date(`${raw.replace(' ', 'T')}+08:00`);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getPhTodayIso() {
    return phIsoDateFormatter.format(new Date());
}

export function formatDate(value, { fallback = '-' } = {}) {
    const date = parsePhDate(value);
    if (!date) return fallback;
    return phDateFormatter.format(date);
}

export function formatDateTime(value, { seconds = false, showTz = false, fallback = '-' } = {}) {
    const date = parsePhDate(value);
    if (!date) return fallback;
    const formatted = seconds
        ? phDateTimeSecondsFormatter.format(date)
        : phDateTimeFormatter.format(date);
    return showTz ? `${formatted} ${PH_TZ_LABEL}` : formatted;
}

export function formatShortDateTime(value, { showTz = false, fallback = '-' } = {}) {
    const date = parsePhDate(value);
    if (!date) return fallback;
    const formatted = phShortDateTimeFormatter.format(date);
    return showTz ? `${formatted} ${PH_TZ_LABEL}` : formatted;
}

export function formatTime(value, { seconds = false, showTz = false, fallback = '-' } = {}) {
    const date = parsePhDate(value);
    if (!date) return fallback;
    const formatted = seconds ? phTimeSecondsFormatter.format(date) : phTimeFormatter.format(date);
    return showTz ? `${formatted} ${PH_TZ_LABEL}` : formatted;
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
