import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { KeyRound, Lock, Save, ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import { CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/ConfirmationModal';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../../components/auth/PasswordStrengthIndicator';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PasswordSettings() {
    const { t } = usePreferences();
    const [showPasswords, setShowPasswords] = useState(false);
    const confirm = useConfirm();
    const { data, setData, put, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const { isStrong } = evaluatePasswordStrength(data.password);
    const passwordsMatch =
        data.password_confirmation.length > 0 && data.password === data.password_confirmation;

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('settings.pw.confirm_title'),
            message: t('settings.pw.confirm_msg'),
            confirmLabel: t('settings.pw.submit_btn'),
            tone: 'amber',
        });
        if (!ok) return;
        put('/settings/password', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Change Password">
            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={KeyRound}
                    title={t('settings.pw.card_title')}
                    subtitle={t('settings.pw.card_sub')}
                    tone="amber"
                />
                <form onSubmit={submit} className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                        <div>
                            <FieldLabel icon={Lock} required size="md">
                                {t('head.pin.current_pw')}
                            </FieldLabel>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                placeholder={t('settings.pw.current_placeholder')}
                                className="ss-input"
                            />
                            {errors.current_password && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {errors.current_password}
                                </p>
                            )}
                        </div>

                        <div>
                            <FieldLabel icon={KeyRound} required size="md">
                                {t('auth.reset.new_password')}
                            </FieldLabel>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder={t('settings.pw.new_placeholder')}
                                className="ss-input"
                            />
                            {errors.password && (
                                <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                            )}
                        </div>

                        <div>
                            <FieldLabel icon={ShieldCheck} required size="md">
                                {t('settings.pw.confirm_label')}
                            </FieldLabel>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder={t('auth.reset.confirm_placeholder')}
                                className="ss-input"
                            />
                        </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showPasswords}
                            onChange={(e) => setShowPasswords(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {t('auth.show_passwords')}
                    </label>

                    <PasswordStrengthIndicator
                        password={data.password}
                        confirmation={data.password_confirmation}
                    />

                    <div>
                        <button
                            type="submit"
                            disabled={processing || !isStrong || !passwordsMatch}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                        >
                            <Save className="h-4 w-4" />
                            {processing ? t('auth.reset.updating') : t('settings.pw.submit_btn')}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
