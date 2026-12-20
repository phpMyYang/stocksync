import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../../components/auth/PasswordStrengthIndicator';

export default function PasswordSettings() {
    const [showPasswords, setShowPasswords] = useState(false);
    const { data, setData, put, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const { isStrong } = evaluatePasswordStrength(data.password);
    const passwordsMatch =
        data.password_confirmation.length > 0 && data.password === data.password_confirmation;

    const submit = (e) => {
        e.preventDefault();
        put('/settings/password', {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <AppLayout title="Change Password">
            <div className="max-w-xl rounded-xl bg-white border border-emerald-100 p-6">
                <form onSubmit={submit} className="space-y-4">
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
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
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
                        {processing ? 'Updating...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
