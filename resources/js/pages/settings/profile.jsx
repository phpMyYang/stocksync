import { useForm, usePage } from '@inertiajs/react';
import { Image, Mail, Save, User, UserCircle } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import { CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/ConfirmationModal';

export default function ProfileSettings({ user }) {
    const confirm = useConfirm();
    const { auth } = usePage().props;
    const currentUser = user || auth?.user;

    const { data, setData, post, processing, errors } = useForm({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        avatar: null,
    });

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Save Profile Changes?',
            message: 'Update your account display name, email address, and profile photo?',
            confirmLabel: 'Save Profile',
            tone: 'emerald',
            details: [
                { label: 'Full Name', value: data.name },
                { label: 'Email', value: data.email },
            ],
        });
        if (!ok) return;
        post('/settings/profile', { forceFormData: true });
    };

    return (
        <AppLayout title="Account Profile">
            <div className="max-w-xl ss-card overflow-hidden">
                <CardHeader
                    icon={UserCircle}
                    title="Profile Information"
                    subtitle="Update your name, email address, and workspace avatar"
                    tone="emerald"
                />
                <form onSubmit={submit} className="ss-card-body space-y-4">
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
                            className="ss-input"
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
                            className="ss-input"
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
                            className="ss-file"
                        />
                        {errors.avatar && (
                            <p className="text-xs text-rose-600 mt-1">{errors.avatar}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                    >
                        <Save className="h-4 w-4" />
                        {processing ? 'Saving...' : 'Save Profile'}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
