import { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../../components/auth/PasswordStrengthIndicator';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ResetPassword({ token, email }) {
    const { t } = usePreferences();
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        token: token || '',
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const { isStrong } = evaluatePasswordStrength(data.password);
    const passwordsMatch =
        data.password_confirmation.length > 0 && data.password === data.password_confirmation;

    const submit = (e) => {
        e.preventDefault();
        post('/reset-password');
    };

    return (
        <AuthLayout title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')}>
            <Head title={t('auth.reset.head')} />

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
                        placeholder="you@school.edu.ph"
                        className="ss-input"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <FieldLabel icon={Lock} htmlFor="password" required size="md">
                        {t('auth.reset.new_password')}
                    </FieldLabel>
                    <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        maxLength={255}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        className="ss-input"
                        placeholder={t('auth.reset.new_placeholder')}
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                    )}
                </div>

                <div>
                    <FieldLabel icon={KeyRound} htmlFor="password_confirmation" required size="md">
                        {t('auth.reset.confirm_password')}
                    </FieldLabel>
                    <input
                        id="password_confirmation"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        maxLength={255}
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        className="ss-input"
                        placeholder={t('auth.reset.confirm_placeholder')}
                    />
                </div>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={showPassword}
                        onChange={(e) => setShowPassword(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    {t('auth.show_passwords')}
                </label>

                <PasswordStrengthIndicator
                    password={data.password}
                    confirmation={data.password_confirmation}
                />

                <button
                    type="submit"
                    disabled={processing || !isStrong || !passwordsMatch}
                    className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                >
                    <CheckCircle2 className="h-4 w-4" />
                    {processing ? t('auth.reset.updating') : t('auth.reset.submit')}
                </button>
            </form>
        </AuthLayout>
    );
}
