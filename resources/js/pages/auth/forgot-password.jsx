import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '../../layouts/AuthLayout';
import TurnstileWidget from '../../components/TurnstileWidget';

export default function ForgotPassword({ status = null }) {
    const [captchaReset, setCaptchaReset] = useState(0);
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        cf_turnstile_response: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/forgot-password', {
            onFinish: () => setCaptchaReset((n) => n + 1),
        });
    };

    return (
        <AuthLayout
            title="Reset your password"
            subtitle="Enter your account email and we will send a password reset link."
        >
            <Head title="Forgot Password" />

            {status && (
                <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-800">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="email"
                        className="block text-xs sm:text-sm font-medium text-slate-700 mb-1"
                    >
                        Email Address
                    </label>
                    <input
                        id="email"
                        type="email"
                        required
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                        placeholder="name@stocksync.local"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <TurnstileWidget
                    resetKey={captchaReset}
                    onVerify={(token) => setData('cf_turnstile_response', token)}
                />
                {errors.cf_turnstile_response && (
                    <p className="text-xs text-rose-600">{errors.cf_turnstile_response}</p>
                )}

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition cursor-pointer"
                >
                    {processing ? 'Sending link...' : 'Email Password Reset Link'}
                </button>

                <div className="text-center pt-1">
                    <Link
                        href="/login"
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                        ← Back to Sign In
                    </Link>
                </div>
            </form>
        </AuthLayout>
    );
}
