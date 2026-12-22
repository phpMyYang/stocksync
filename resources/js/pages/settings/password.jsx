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

export default function PasswordSettings() {
    const confirm = useConfirm();
    const [showPasswords, setShowPasswords] = useState(false);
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
            title: 'Update Account Password?',
            message: 'Your new password will take effect immediately on your next sign-in.',
            confirmLabel: 'Update Password',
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
            <div className="max-w-xl ss-card overflow-hidden">
                <CardHeader
                    icon={KeyRound}
                    title="Security & Password"
                    subtitle="Use a strong, unique password to protect your StockSync account"
                    tone="emerald"
                />
                <form onSubmit={submit} className="ss-card-body space-y-4">
                    <div>
                        <FieldLabel icon={Lock} required size="md">
                            Current Password
                        </FieldLabel>
                        <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            value={data.current_password}
                            onChange={(e) => setData('current_password', e.target.value)}
                            placeholder="Enter your current password"
                            className="ss-input"
                        />
                        {errors.current_password && (
                            <p className="text-xs text-rose-600 mt-1">{errors.current_password}</p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={KeyRound} required size="md">
                            New Password
                        </FieldLabel>
                        <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder="Enter a strong new password"
                            className="ss-input"
                        />
                        {errors.password && (
                            <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={ShieldCheck} required size="md">
                            Confirm New Password
                        </FieldLabel>
                        <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            placeholder="Re-enter your new password"
                            className="ss-input"
                        />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showPasswords}
                            onChange={(e) => setShowPasswords(e.target.checked)}
                            className="ss-checkbox"
                        />
                        Show passwords
                    </label>

                    <PasswordStrengthIndicator
                        password={data.password}
                        confirmation={data.password_confirmation}
                    />

                    <button
                        type="submit"
                        disabled={processing || !isStrong || !passwordsMatch}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                    >
                        <Save className="h-4 w-4" />
                        {processing ? 'Updating...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
