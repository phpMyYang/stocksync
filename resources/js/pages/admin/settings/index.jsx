import { useForm } from '@inertiajs/react';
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
    Settings2,
    Smartphone,
    Trash2,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import SchoolYearManagerCard from '../../../components/admin/SchoolYearManagerCard';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function AdminSettingsIndex({ settings, schoolYears = [] }) {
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
        portal_max_pin_attempts: settings?.portal_max_pin_attempts ?? 5,
        portal_lockout_minutes: settings?.portal_lockout_minutes ?? 15,
        portal_pin_expiry_days: settings?.portal_pin_expiry_days ?? 90,
        recycle_bin_retention_days: settings?.recycle_bin_retention_days ?? 30,
    });

    const saveSettings = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Save System Settings?',
            message:
                'Updated branding, contacts, and security policies will apply system-wide immediately.',
            confirmLabel: 'Save Settings',
            tone: 'emerald',
            details: [
                { label: 'School Name', value: configForm.data.school_name },
                {
                    label: 'Turnstile Portal',
                    value: configForm.data.portal_turnstile_enabled ? 'Enabled' : 'Disabled',
                },
                {
                    label: 'Bin Retention',
                    value: `${configForm.data.recycle_bin_retention_days} day(s)`,
                },
            ],
        });
        if (!ok) return;
        configForm.transform((data) => ({
            ...data,
            portal_turnstile_enabled: data.portal_turnstile_enabled ? 1 : 0,
        }));
        configForm.post('/admin/settings', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <AppLayout title="System Configuration, Security & School Years">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <form onSubmit={saveSettings} className="ss-card p-5 space-y-4">
                    <CardHeader
                        icon={Settings2}
                        title="Branding, Contacts, Security & Retention"
                        tone="emerald"
                        bordered={false}
                    />

                    <div>
                        <FieldLabel
                            icon={Building2}
                            required
                            value={configForm.data.school_name}
                            maxLength={150}
                        >
                            School Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={150}
                            placeholder="e.g., StockSync Academy"
                            value={configForm.data.school_name}
                            onChange={(e) => configForm.setData('school_name', e.target.value)}
                            className="ss-input"
                        />
                        {configForm.errors.school_name && (
                            <p className="text-xs text-rose-600 mt-1">
                                {configForm.errors.school_name}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <FieldLabel
                                icon={Receipt}
                                value={configForm.data.receipt_header}
                                maxLength={255}
                            >
                                Receipt Header
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={255}
                                placeholder="e.g., Official School Supplies Store"
                                value={configForm.data.receipt_header}
                                onChange={(e) =>
                                    configForm.setData('receipt_header', e.target.value)
                                }
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel
                                icon={FileText}
                                value={configForm.data.receipt_footer}
                                maxLength={255}
                            >
                                Receipt Footer
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={255}
                                placeholder="e.g., Thank you! Please keep this receipt."
                                value={configForm.data.receipt_footer}
                                onChange={(e) =>
                                    configForm.setData('receipt_footer', e.target.value)
                                }
                                className="ss-input"
                            />
                        </div>
                    </div>

                    <div>
                        <FieldLabel icon={Image}>School Logo</FieldLabel>
                        {settings?.school_logo && (
                            <img
                                src={`/storage/${settings.school_logo}`}
                                alt="School logo"
                                className="h-12 w-12 rounded-xl object-cover border border-slate-200 mb-2"
                            />
                        )}
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                                configForm.setData('school_logo', e.target.files?.[0] || null)
                            }
                            className="ss-file"
                        />
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3.5">
                        <p className="text-xs font-bold uppercase text-slate-500">
                            Landing Footer Contacts &amp; Social Media
                        </p>
                        <div>
                            <FieldLabel
                                icon={MapPin}
                                value={configForm.data.school_address}
                                maxLength={255}
                            >
                                Campus Address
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
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                                <FieldLabel
                                    icon={Smartphone}
                                    size="xs"
                                    value={configForm.data.school_mobile}
                                    maxLength={50}
                                >
                                    Cellphone
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={50}
                                    value={configForm.data.school_mobile}
                                    onChange={(e) =>
                                        configForm.setData('school_mobile', e.target.value)
                                    }
                                    placeholder="+63 917 000 0000"
                                    className="ss-input"
                                />
                            </div>
                            <div>
                                <FieldLabel
                                    icon={Phone}
                                    size="xs"
                                    value={configForm.data.school_telephone}
                                    maxLength={50}
                                >
                                    Telephone
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={50}
                                    value={configForm.data.school_telephone}
                                    onChange={(e) =>
                                        configForm.setData('school_telephone', e.target.value)
                                    }
                                    placeholder="(02) 8123-4567"
                                    className="ss-input"
                                />
                            </div>
                            <div>
                                <FieldLabel
                                    icon={Mail}
                                    size="xs"
                                    value={configForm.data.school_email}
                                    maxLength={120}
                                >
                                    Email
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
                                    Facebook URL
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
                            </div>
                            <div>
                                <FieldLabel
                                    icon={Globe}
                                    size="xs"
                                    value={configForm.data.social_instagram}
                                    maxLength={255}
                                >
                                    Instagram URL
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
                            </div>
                            <div>
                                <FieldLabel
                                    icon={Globe}
                                    size="xs"
                                    value={configForm.data.social_whatsapp}
                                    maxLength={255}
                                >
                                    WhatsApp URL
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
                            </div>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3.5">
                        <p className="text-xs font-bold uppercase text-slate-500">
                            Department Portal Security Controls
                        </p>
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={configForm.data.portal_turnstile_enabled}
                                onChange={(e) =>
                                    configForm.setData('portal_turnstile_enabled', e.target.checked)
                                }
                                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            Enforce Cloudflare Turnstile on Department Portal
                        </label>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                                <FieldLabel icon={AlertTriangle} required size="xs">
                                    Max PIN Tries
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
                            </div>
                            <div>
                                <FieldLabel icon={Clock} required size="xs">
                                    Lockout (min)
                                </FieldLabel>
                                <input
                                    type="number"
                                    min={1}
                                    max={1440}
                                    required
                                    placeholder="15"
                                    value={configForm.data.portal_lockout_minutes}
                                    onChange={(e) =>
                                        configForm.setData('portal_lockout_minutes', e.target.value)
                                    }
                                    className="ss-input font-mono"
                                />
                            </div>
                            <div>
                                <FieldLabel icon={KeyRound} required size="xs">
                                    PIN Expiry (d)
                                </FieldLabel>
                                <input
                                    type="number"
                                    min={7}
                                    max={365}
                                    required
                                    placeholder="90"
                                    value={configForm.data.portal_pin_expiry_days}
                                    onChange={(e) =>
                                        configForm.setData('portal_pin_expiry_days', e.target.value)
                                    }
                                    className="ss-input font-mono"
                                />
                            </div>
                            <div>
                                <FieldLabel icon={Trash2} required size="xs">
                                    Retention (d)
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
                            </div>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={configForm.processing}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        <Save className="h-3.5 w-3.5" />
                        {configForm.processing ? 'Saving...' : 'Save System Settings'}
                    </button>
                </form>

                <SchoolYearManagerCard schoolYears={schoolYears} />
            </div>
        </AppLayout>
    );
}
