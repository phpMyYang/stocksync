import { useForm, usePage } from '@inertiajs/react';
import { Image, Mail, Save, User, UserCircle } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import FieldLabel from '../../components/ui/FieldLabel';
import { CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ProfileSettings({ user }) {
    const { auth } = usePage().props;
    const { t } = usePreferences();
    const confirm = useConfirm();
    const currentUser = user || auth?.user;

    const { data, setData, post, processing, errors } = useForm({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        avatar: null,
    });

    const submit = async (e) => {
        e.preventDefault();
        const emailChanged =
            currentUser?.email &&
            data.email.trim().toLowerCase() !== currentUser.email.trim().toLowerCase();
        const ok = await confirm({
            title: t('settings.profile.confirm_title'),
            message: emailChanged
                ? t('settings.profile.confirm_email_msg')
                : t('settings.profile.confirm_msg'),
            confirmLabel: t('settings.profile.save_btn'),
            tone: emailChanged ? 'amber' : 'emerald',
            details: [
                { label: t('head.stu.col_fullname'), value: data.name },
                { label: t('head.sup.email_label'), value: data.email },
                ...(data.avatar
                    ? [{ label: t('settings.profile.new_avatar'), value: data.avatar.name }]
                    : []),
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
                    title={t('settings.profile.card_title')}
                    subtitle={t('settings.profile.card_sub')}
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
                            {t('head.stu.col_fullname')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={255}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder={t('settings.profile.name_placeholder')}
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
                            {t('auth.email')}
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
                            {t('settings.profile.avatar_label')}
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
                        {processing ? t('staff.stock.saving') : t('settings.profile.save_btn')}
                    </button>
                </form>
            </div>
        </AppLayout>
    );
}
