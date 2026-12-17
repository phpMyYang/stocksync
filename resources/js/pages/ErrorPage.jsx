import { Head, Link } from '@inertiajs/react';

const TITLES = {
    403: 'Access Forbidden',
    404: 'Page Not Found',
    429: 'Too Many Requests',
    500: 'Server Error',
    503: 'Service Unavailable',
};

export default function ErrorPage({ status = 500, message }) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-[#ECFAE5] p-6">
            <Head title={`${status} - ${TITLES[status] ?? 'Error'}`} />
            <div className="w-full max-w-md rounded-2xl border border-[#DDF6D2] bg-white p-8 text-center shadow-sm">
                <p className="text-5xl font-extrabold text-emerald-700">{status}</p>
                <h1 className="mt-3 text-xl font-bold text-slate-900">
                    {TITLES[status] ?? 'Unexpected Error'}
                </h1>
                <p className="mt-2 text-sm text-slate-600">
                    {message || 'Please try again or return to the dashboard.'}
                </p>
                <Link
                    href="/"
                    className="mt-6 inline-block rounded-lg bg-[#B0DB9C] px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-emerald-300"
                >
                    Back to Home
                </Link>
            </div>
        </div>
    );
}
