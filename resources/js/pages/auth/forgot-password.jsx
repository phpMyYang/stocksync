import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Mail, Send } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import TurnstileWidget from '../../components/TurnstileWidget';
import FieldLabel from '../../components/ui/FieldLabel';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ForgotPassword({ status = null }) {
    const { t } = usePreferences();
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
        <AuthLayout title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')}>
            <Head title={t('auth.forgot.head')} />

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
                        required
                        maxLength={255}
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        className="ss-input"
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
                    className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                    <Send className="h-4 w-4" />
                    {processing ? t('auth.forgot.sending') : t('auth.forgot.submit')}
                </button>

                <div className="text-center pt-1">
                    <Link
                        href="/login"
                        className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                        {t('auth.forgot.back_login')}
                    </Link>
                </div>
            </form>
        </AuthLayout>
    );
}
