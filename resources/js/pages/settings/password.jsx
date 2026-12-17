import { useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';

export default function PasswordSettings() {
    const { data, setData, put, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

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
                            type="password"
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
                            type="password"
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
                            type="password"
                            required
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 cursor-pointer"
                    >
                        {processing ? 'Updating...' : 'Update Password'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
