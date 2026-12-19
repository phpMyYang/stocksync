import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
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
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Current Password
                        </label>
                        <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            value={data.current_password}
                            onChange={(e) => setData('current_password', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        {errors.current_password && (
                            <p className="text-xs text-rose-600 mt-1">{errors.current_password}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            New Password
                        </label>
                        <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        {errors.password && (
                            <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Confirm New Password
                        </label>
                        <input
                            type={showPasswords ? 'text' : 'password'}
                            required
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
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
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold px-4 py-2 cursor-pointer"
                    >
                        {processing ? 'Updating...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
