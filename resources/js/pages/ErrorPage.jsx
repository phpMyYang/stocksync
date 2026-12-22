import { Head, Link } from '@inertiajs/react';
import { usePreferences } from '../contexts/PreferencesContext';

const TITLE_KEYS = {
    403: 'error.403',
    404: 'error.404',
    429: 'error.429',
    500: 'error.500',
    503: 'error.503',
};

export default function ErrorPage({ status = 500, message }) {
    const { t } = usePreferences();
    const title = t(TITLE_KEYS[status] || 'error.unexpected');

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4faf5] p-6">
            <Head title={`${status} - ${title}`} />
            <div className="w-full max-w-md ss-card p-8 text-center">
                <p className="text-5xl font-extrabold text-emerald-700">{status}</p>
                <h1 className="mt-3 text-xl font-bold text-slate-900">{title}</h1>
                <p className="mt-2 text-sm text-slate-600">{message || t('error.default_msg')}</p>
                <Link
                    href="/"
                    className="mt-6 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                >
                    {t('error.back_home')}
                </Link>
            </div>
        </div>
    );
}
