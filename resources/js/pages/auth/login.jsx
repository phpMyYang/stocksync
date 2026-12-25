import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Lock, LogIn, Mail } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import TurnstileWidget from '../../components/TurnstileWidget';
import FieldLabel from '../../components/ui/FieldLabel';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function Login({ canResetPassword = true, status = null }) {
    const { t } = usePreferences();
    const [captchaReset, setCaptchaReset] = useState(0);
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
        cf_turnstile_response: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/login', {
            onError: () => setCaptchaReset((n) => n + 1),
        });
    };

    return (
        <AuthLayout title={t('auth.login.title')} subtitle={t('auth.login.subtitle')}>
            <Head title={t('auth.login.head')} />

            {status && (
                <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-800">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <FieldLabel icon={Mail} htmlFor="email" required size="md">
                        {t('auth.email')}
                    </FieldLabel>
                    <input
                        id="email"
                        type="email"
                        autoComplete="username"
                        required
                        maxLength={255}
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="ss-input"
                        placeholder="name@stocksync.local"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <FieldLabel
                        icon={Lock}
                        htmlFor="password"
                        required
                        size="md"
                        rightSlot={
                            canResetPassword ? (
                                <Link
                                    href="/forgot-password"
                                    className="text-xs font-medium text-emerald-700 hover:underline"
                                >
                                    {t('auth.forgot_link')}
                                </Link>
                            ) : null
                        }
                    >
                        {t('auth.password')}
                    </FieldLabel>
                    <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        maxLength={255}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="ss-input"
                        placeholder="••••••••••••"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showPassword}
                            onChange={(e) => setShowPassword(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {t('auth.show_password')}
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {t('auth.remember_me')}
                    </label>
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
                    className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                    <LogIn className="h-4 w-4" />
                    {processing ? t('auth.signing_in') : t('auth.sign_in')}
                </button>

                <div className="text-center pt-1">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-emerald-700 hover:underline transition"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        {t('auth.back_home')}
                    </Link>
                </div>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
                <p className="text-xs text-slate-500 mb-2">{t('auth.dept_prompt')}</p>
                <Link
                    href="/request-supplies"
                    className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition"
                >
                    {t('auth.dept_portal_link')}
                </Link>
            </div>
        </AuthLayout>
    );
}
