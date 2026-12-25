import { useEffect, useMemo, useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import { Image, Mail, Phone, Save, User, UserCircle } from 'lucide-react';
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
    const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(null);

    const { data, setData, post, processing, errors } = useForm({
        name: currentUser?.name || '',
        email: currentUser?.email || '',
        contact_number: currentUser?.contact_number || '',
        avatar: null,
    });

    useEffect(() => {
        if (!data.avatar) {
            setAvatarPreviewUrl(null);
            return undefined;
        }

        const objectUrl = URL.createObjectURL(data.avatar);
        setAvatarPreviewUrl(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [data.avatar]);

    const initials = useMemo(() => {
        const source = (data.name || currentUser?.name || 'U').trim();
        return source
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase() || '')
            .join('');
    }, [data.name, currentUser?.name]);

    const resolvedAvatarSrc =
        avatarPreviewUrl || (currentUser?.avatar ? `/media/avatar?v=${encodeURIComponent(currentUser.avatar)}` : null);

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
                ...(data.contact_number
                    ? [{ label: t('admin.acc.contact_label'), value: data.contact_number }]
                    : []),
                ...(data.avatar
                    ? [{ label: t('settings.profile.new_avatar'), value: data.avatar.name }]
                    : []),
            ],
        });
        if (!ok) return;
        post('/settings/profile', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => setData('avatar', null),
        });
    };

    return (
        <AppLayout title="Account Profile">
            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={UserCircle}
                    title={t('settings.profile.card_title')}
                    subtitle={t('settings.profile.card_sub')}
                    tone="emerald"
                />
                <form onSubmit={submit} className="ss-card-body space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                        <div>
                            <FieldLabel icon={Image} size="md">
                                {t('settings.profile.avatar_label')}
                            </FieldLabel>
                            <div className="flex items-center gap-3">
                                {resolvedAvatarSrc ? (
                                    <img
                                        src={resolvedAvatarSrc}
                                        alt={data.name || 'Profile avatar'}
                                        className="h-10 w-10 rounded-xl object-cover border border-emerald-200 dark:border-emerald-800 shrink-0 shadow-2xs"
                                    />
                                ) : (
                                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white text-xs font-extrabold shadow-2xs">
                                        {initials || 'U'}
                                    </span>
                                )}
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => setData('avatar', e.target.files?.[0] || null)}
                                    className="ss-file flex-1 min-w-0"
                                />
                            </div>
                            {errors.avatar && (
                                <p className="text-xs text-rose-600 mt-1">{errors.avatar}</p>
                            )}
                        </div>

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
                            {errors.name && (
                                <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                            )}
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
                            <FieldLabel
                                icon={Phone}
                                size="md"
                                value={data.contact_number}
                                maxLength={30}
                            >
                                {t('admin.acc.contact_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={30}
                                pattern="[0-9+\-\s()]+"
                                value={data.contact_number}
                                onChange={(e) => setData('contact_number', e.target.value)}
                                placeholder={t('admin.acc.contact_placeholder')}
                                className="ss-input"
                            />
                            {errors.contact_number && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {errors.contact_number}
                                </p>
                            )}
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                        >
                            <Save className="h-4 w-4" />
                            {processing ? t('staff.stock.saving') : t('settings.profile.save_btn')}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
