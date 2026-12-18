import { Link, useForm } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
import TurnstileWidget from '../../components/TurnstileWidget';

export default function Login({ canResetPassword = true, status = null }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
        cf_turnstile_response: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <AuthLayout
            title="Sign in to StockSync"
            subtitle="Use your assigned role credentials to continue."
        >
            {status && (
                <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-800">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="email"
                        className="block text-sm font-medium text-slate-700 mb-1"
                    >
                        Email Address
                    </label>
                    <input
                        id="email"
                        type="email"
                        autoComplete="username"
                        required
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        placeholder="name@stocksync.local"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium text-slate-700"
                        >
                            Password
                        </label>
                        {canResetPassword && (
                            <Link
                                href="/forgot-password"
                                className="text-xs font-medium text-emerald-700 hover:underline"
                            >
                                Forgot password?
                            </Link>
                        )}
                    </div>
                    <input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        placeholder="••••••••••••"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                    )}
                </div>

                <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        Remember me
                    </label>
                </div>

                <TurnstileWidget onVerify={(token) => setData('cf_turnstile_response', token)} />
                {errors.cf_turnstile_response && (
                    <p className="text-xs text-rose-600">{errors.cf_turnstile_response}</p>
                )}

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition cursor-pointer"
                >
                    {processing ? 'Signing in...' : 'Sign In'}
                </button>
            </form>

            <div className="mt-6 pt-4 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500 mb-1.5">
                    Department Representative? No account needed.
                </p>
                <Link
                    href="/request-supplies"
                    className="inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition"
                >
                    Open Department Supply Portal &amp; Status Tracker →
                </Link>
            </div>
        </AuthLayout>
    );
}
