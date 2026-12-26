import { router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Building2,
    Clock,
    FileText,
    Globe,
    Image,
    KeyRound,
    Mail,
    MapPin,
    Phone,
    Receipt,
    Save,
    Settings,
    Smartphone,
    Trash2,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import FieldLabel from '../../../components/ui/FieldLabel';
import FieldError from '../../../components/ui/FieldError';
import { CardHeader } from '../../../components/ui/Card';
import SchoolYearManagerCard from '../../../components/admin/SchoolYearManagerCard';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function AdminSettingsIndex({ settings, schoolYears = [] }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const configForm = useForm({
        school_name: settings?.school_name || 'StockSync Academy',
        receipt_header: settings?.receipt_header || '',
        receipt_footer: settings?.receipt_footer || '',
        school_logo: null,
        school_address: settings?.school_address || '',
        school_mobile: settings?.school_mobile || '',
        school_telephone: settings?.school_telephone || '',
        school_email: settings?.school_email || '',
        social_facebook: settings?.social_facebook || '',
        social_instagram: settings?.social_instagram || '',
        social_whatsapp: settings?.social_whatsapp || '',
        portal_turnstile_enabled: !!settings?.portal_turnstile_enabled,
        single_session_enabled: settings?.single_session_enabled ?? true,
        portal_max_pin_attempts: settings?.portal_max_pin_attempts ?? 5,
        portal_lockout_minutes: settings?.portal_lockout_minutes ?? 15,
        portal_pin_expiry_days: settings?.portal_pin_expiry_days ?? 90,
        recycle_bin_retention_days: settings?.recycle_bin_retention_days ?? 30,
    });

    const saveSettings = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('admin.set.confirm_title'),
            message: t('admin.set.confirm_msg'),
            confirmLabel: t('admin.set.confirm_btn'),
            tone: 'emerald',
            details: [
                { label: t('admin.set.school_name'), value: configForm.data.school_name },
                {
                    label: t('admin.set.turnstile_detail'),
                    value: configForm.data.portal_turnstile_enabled
                        ? t('staff.dash.badge_enabled')
                        : t('staff.dash.badge_disabled'),
                },
                {
                    label: t('admin.set.single_session_detail'),
                    value: configForm.data.single_session_enabled
                        ? t('staff.dash.badge_enabled')
                        : t('staff.dash.badge_disabled'),
                },
                {
                    label: t('admin.set.retention_detail'),
                    value: t('admin.set.days_val', {
                        count: configForm.data.recycle_bin_retention_days,
                    }),
                },
            ],
        });
        if (!ok) return;
        configForm.transform((data) => ({
            ...data,
            portal_turnstile_enabled: data.portal_turnstile_enabled ? 1 : 0,
            single_session_enabled: data.single_session_enabled ? 1 : 0,
        }));
        configForm.post('/admin/settings', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <AppLayout title="System Configuration, Security & School Years">
            <div className="flex flex-col gap-6 mb-6">
                <form onSubmit={saveSettings} className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Settings}
                        title={t('admin.set.form_title')}
                        subtitle={t('admin.set.form_sub')}
                        tone="emerald"
                    />
                    <div className="ss-card-body space-y-4">
                        <div>
                            <FieldLabel
                                icon={Building2}
                                required
                                value={configForm.data.school_name}
                                maxLength={150}
                            >
                                {t('admin.set.school_name')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={150}
                                placeholder="StockSync Academy"
                                value={configForm.data.school_name}
                                onChange={(e) => configForm.setData('school_name', e.target.value)}
                                className="ss-input"
                            />
                            <FieldError message={configForm.errors.school_name} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <FieldLabel
                                    icon={Receipt}
                                    value={configForm.data.receipt_header}
                                    maxLength={255}
                                >
                                    {t('admin.set.receipt_header')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={255}
                                    placeholder={t('admin.set.receipt_header_placeholder')}
                                    value={configForm.data.receipt_header}
                                    onChange={(e) =>
                                        configForm.setData('receipt_header', e.target.value)
                                    }
                                    className="ss-input"
                                />
                                <FieldError message={configForm.errors.receipt_header} />
                            </div>
                            <div>
                                <FieldLabel
                                    icon={FileText}
                                    value={configForm.data.receipt_footer}
                                    maxLength={255}
                                >
                                    {t('admin.set.receipt_footer')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={255}
                                    placeholder={t('admin.set.receipt_footer_placeholder')}
                                    value={configForm.data.receipt_footer}
                                    onChange={(e) =>
                                        configForm.setData('receipt_footer', e.target.value)
                                    }
                                    className="ss-input"
                                />
                                <FieldError message={configForm.errors.receipt_footer} />
                            </div>
                        </div>

                        <div>
                            <FieldLabel icon={Image}>{t('admin.set.school_logo')}</FieldLabel>
                            {settings?.school_logo && (
                                <div className="flex items-center gap-3 mb-2">
                                    <img
                                        src={`/storage/${settings.school_logo}`}
                                        alt="School logo"
                                        className="h-12 w-12 rounded-xl object-cover border border-slate-200"
                                    />
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            const ok = await confirm({
                                                title: t('admin.set.confirm_remove_logo_title'),
                                                message: t('admin.set.confirm_remove_logo_msg'),
                                                confirmLabel: t('admin.set.remove_logo_btn'),
                                                tone: 'rose',
                                            });
                                            if (!ok) return;
                                            router.delete('/admin/settings/logo', {
                                                preserveScroll: true,
                                            });
                                        }}
                                        className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                        {t('admin.set.remove_logo_btn')}
                                    </button>
                                </div>
                            )}
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) =>
                                    configForm.setData('school_logo', e.target.files?.[0] || null)
                                }
                                className="ss-file"
                            />
                            <FieldError message={configForm.errors.school_logo} />
                        </div>

                        <div className="pt-3 border-t border-slate-100 space-y-3.5">
                            <p className="text-xs font-bold uppercase text-slate-500">
                                {t('admin.set.contacts_heading')}
                            </p>
                            <div>
                                <FieldLabel
                                    icon={MapPin}
                                    value={configForm.data.school_address}
                                    maxLength={255}
                                >
                                    {t('admin.set.campus_address')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={255}
                                    value={configForm.data.school_address}
                                    onChange={(e) =>
                                        configForm.setData('school_address', e.target.value)
                                    }
                                    placeholder="Supply Office, Main Campus, Rodriguez, Rizal"
                                    className="ss-input"
                                />
                                <FieldError message={configForm.errors.school_address} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <FieldLabel
                                        icon={Smartphone}
                                        size="xs"
                                        value={configForm.data.school_mobile}
                                        maxLength={50}
                                    >
                                        {t('admin.set.cellphone')}
                                    </FieldLabel>
                                    <input
                                        type="text"
                                        maxLength={50}
                                        pattern="[0-9+\-\s()]+"
                                        value={configForm.data.school_mobile}
                                        onChange={(e) =>
                                            configForm.setData('school_mobile', e.target.value)
                                        }
                                        placeholder="+63 917 000 0000"
                                        className="ss-input"
                                    />
                                    <FieldError message={configForm.errors.school_mobile} />
                                </div>
                                <div>
                                    <FieldLabel
                                        icon={Phone}
                                        size="xs"
                                        value={configForm.data.school_telephone}
                                        maxLength={50}
                                    >
                                        {t('admin.set.telephone')}
                                    </FieldLabel>
                                    <input
                                        type="text"
                                        maxLength={50}
                                        pattern="[0-9+\-\s()]+"
                                        value={configForm.data.school_telephone}
                                        onChange={(e) =>
                                            configForm.setData('school_telephone', e.target.value)
                                        }
                                        placeholder="(02) 8123-4567"
                                        className="ss-input"
                                    />
                                    <FieldError message={configForm.errors.school_telephone} />
                                </div>
                                <div>
                                    <FieldLabel
                                        icon={Mail}
                                        size="xs"
                                        value={configForm.data.school_email}
                                        maxLength={120}
                                    >
                                        {t('head.sup.email_label')}
                                    </FieldLabel>
                                    <input
                                        type="email"
                                        maxLength={120}
                                        value={configForm.data.school_email}
                                        onChange={(e) =>
                                            configForm.setData('school_email', e.target.value)
                                        }
                                        placeholder="supplies@school.edu.ph"
                                        className="ss-input"
                                    />
                                    <FieldError message={configForm.errors.school_email} />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <FieldLabel
                                        icon={Globe}
                                        size="xs"
                                        value={configForm.data.social_facebook}
                                        maxLength={255}
                                    >
                                        {t('admin.set.facebook_url')}
                                    </FieldLabel>
                                    <input
                                        type="url"
                                        maxLength={255}
                                        value={configForm.data.social_facebook}
                                        onChange={(e) =>
                                            configForm.setData('social_facebook', e.target.value)
                                        }
                                        placeholder="https://facebook.com/..."
                                        className="ss-input"
                                    />
                                    <FieldError message={configForm.errors.social_facebook} />
                                </div>
                                <div>
                                    <FieldLabel
                                        icon={Globe}
                                        size="xs"
                                        value={configForm.data.social_instagram}
                                        maxLength={255}
                                    >
                                        {t('admin.set.instagram_url')}
                                    </FieldLabel>
                                    <input
                                        type="url"
                                        maxLength={255}
                                        value={configForm.data.social_instagram}
                                        onChange={(e) =>
                                            configForm.setData('social_instagram', e.target.value)
                                        }
                                        placeholder="https://instagram.com/..."
                                        className="ss-input"
                                    />
                                    <FieldError message={configForm.errors.social_instagram} />
                                </div>
                                <div>
                                    <FieldLabel
                                        icon={Globe}
                                        size="xs"
                                        value={configForm.data.social_whatsapp}
                                        maxLength={255}
                                    >
                                        {t('admin.set.whatsapp_url')}
                                    </FieldLabel>
                                    <input
                                        type="url"
                                        maxLength={255}
                                        value={configForm.data.social_whatsapp}
                                        onChange={(e) =>
                                            configForm.setData('social_whatsapp', e.target.value)
                                        }
                                        placeholder="https://wa.me/639..."
                                        className="ss-input"
                                    />
                                    <FieldError message={configForm.errors.social_whatsapp} />
                                </div>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 space-y-3.5">
                            <p className="text-xs font-bold uppercase text-slate-500">
                                {t('admin.set.security_heading')}
                            </p>

                            <div className="space-y-2.5">
                                <div>
                                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={configForm.data.portal_turnstile_enabled}
                                            onChange={(e) =>
                                                configForm.setData(
                                                    'portal_turnstile_enabled',
                                                    e.target.checked
                                                )
                                            }
                                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                        />
                                        {t('admin.set.turnstile_toggle')}
                                    </label>
                                    <FieldError
                                        message={configForm.errors.portal_turnstile_enabled}
                                    />
                                </div>

                                <div>
                                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={configForm.data.single_session_enabled}
                                            onChange={(e) =>
                                                configForm.setData(
                                                    'single_session_enabled',
                                                    e.target.checked
                                                )
                                            }
                                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                        />
                                        {t('admin.set.single_session_toggle')}
                                    </label>
                                    <p className="mt-1 pl-6 text-[11px] text-slate-500 leading-relaxed">
                                        {t('admin.set.single_session_hint')}
                                    </p>
                                    <FieldError
                                        message={configForm.errors.single_session_enabled}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div>
                                    <FieldLabel icon={AlertTriangle} required size="xs">
                                        {t('admin.set.max_pin_tries')}
                                    </FieldLabel>
                                    <input
                                        type="number"
                                        min={3}
                                        max={20}
                                        required
                                        placeholder="5"
                                        value={configForm.data.portal_max_pin_attempts}
                                        onChange={(e) =>
                                            configForm.setData(
                                                'portal_max_pin_attempts',
                                                e.target.value
                                            )
                                        }
                                        className="ss-input font-mono"
                                    />
                                    <FieldError
                                        message={configForm.errors.portal_max_pin_attempts}
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={Clock} required size="xs">
                                        {t('admin.set.lockout_min')}
                                    </FieldLabel>
                                    <input
                                        type="number"
                                        min={1}
                                        max={1440}
                                        required
                                        placeholder="15"
                                        value={configForm.data.portal_lockout_minutes}
                                        onChange={(e) =>
                                            configForm.setData(
                                                'portal_lockout_minutes',
                                                e.target.value
                                            )
                                        }
                                        className="ss-input font-mono"
                                    />
                                    <FieldError
                                        message={configForm.errors.portal_lockout_minutes}
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={KeyRound} required size="xs">
                                        {t('admin.set.pin_expiry_d')}
                                    </FieldLabel>
                                    <input
                                        type="number"
                                        min={7}
                                        max={365}
                                        required
                                        placeholder="90"
                                        value={configForm.data.portal_pin_expiry_days}
                                        onChange={(e) =>
                                            configForm.setData(
                                                'portal_pin_expiry_days',
                                                e.target.value
                                            )
                                        }
                                        className="ss-input font-mono"
                                    />
                                    <FieldError
                                        message={configForm.errors.portal_pin_expiry_days}
                                    />
                                </div>
                                <div>
                                    <FieldLabel icon={Trash2} required size="xs">
                                        {t('admin.set.retention_d')}
                                    </FieldLabel>
                                    <input
                                        type="number"
                                        min={1}
                                        max={365}
                                        required
                                        placeholder="30"
                                        value={configForm.data.recycle_bin_retention_days}
                                        onChange={(e) =>
                                            configForm.setData(
                                                'recycle_bin_retention_days',
                                                e.target.value
                                            )
                                        }
                                        className="ss-input font-mono"
                                    />
                                    <FieldError
                                        message={configForm.errors.recycle_bin_retention_days}
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={configForm.processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <Save className="h-3.5 w-3.5" />
                            {configForm.processing
                                ? t('staff.stock.saving')
                                : t('admin.set.save_btn')}
                        </button>
                    </div>
                </form>

                <SchoolYearManagerCard schoolYears={schoolYears} />
            </div>
        </AppLayout>
    );
}
