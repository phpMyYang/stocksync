import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Home, ShieldAlert } from 'lucide-react';
import FlashToaster from '../components/FlashToaster';
import { usePreferences } from '../contexts/PreferencesContext';

const TITLE_KEYS = {
    401: 'error.401',
    403: 'error.403',
    404: 'error.404',
    405: 'error.405',
    413: 'error.413',
    419: 'error.419',
    429: 'error.429',
    500: 'error.500',
    503: 'error.503',
};

export default function ErrorPage({ status = 500, message }) {
    const { t } = usePreferences();
    const title = t(TITLE_KEYS[status] || 'error.unexpected');

    return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4faf5] dark:bg-[#08110c] p-6">
            <Head title={`${status} - ${title}`} />
            <FlashToaster />
            <div className="w-full max-w-md ss-card p-8 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400">
                    <ShieldAlert className="h-6 w-6" />
                </div>
                <p className="text-5xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400">
                    {status}
                </p>
                <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">{title}</h1>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {message || t('error.default_msg')}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => window.history.back()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#13221b] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#182b22] transition cursor-pointer"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        {t('error.go_back')}
                    </button>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                    >
                        <Home className="h-4 w-4" />
                        {t('error.back_home')}
                    </Link>
                </div>
            </div>
        </div>
    );
}
