import { useForm, usePage } from '@inertiajs/react';
import { Image, Mail, User } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';

export default function ProfileSettings({ user }) {
    const { auth } = usePage().props;
    const currentUser = user || auth?.user;

    const { data, setData, post, processing, errors } = useForm({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        avatar: null,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/settings/profile', { forceFormData: true });
    };

    return (
        <AppLayout title="Account Profile">
            <div className="max-w-xl rounded-xl bg-white border border-emerald-100 p-6">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <FieldLabel
                            icon={User}
                            required
                            size="md"
                            value={data.name}
                            maxLength={255}
                        >
                            Full Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={255}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <FieldLabel
                            icon={Mail}
                            required
                            size="md"
                            value={data.email}
                            maxLength={255}
                        >
                            Email Address
                        </FieldLabel>
                        <input
                            type="email"
                            required
                            maxLength={255}
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="you@school.edu.ph"
                            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                        />
                        {errors.email && (
                            <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={Image} size="md">
                            Profile Avatar
                        </FieldLabel>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => setData('avatar', e.target.files?.[0] || null)}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-semibold file:text-emerald-700"
                        />
                        {errors.avatar && (
                            <p className="text-xs text-rose-600 mt-1">{errors.avatar}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 cursor-pointer"
                    >
                        {processing ? 'Saving...' : 'Save Profile'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
