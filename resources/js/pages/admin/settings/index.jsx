import { router, useForm } from '@inertiajs/react';
import AppLayout from '../../../layouts/AppLayout';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';

export default function AdminSettingsIndex({ settings, schoolYears = [] }) {
    const syPagination = useClientPagination(schoolYears, 5, String(schoolYears.length));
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

    const syForm = useForm({
        name: '',
        starts_at: '',
        ends_at: '',
        set_active: false,
    });

    const saveSettings = (e) => {
        e.preventDefault();
        configForm.transform((data) => ({
            ...data,
            portal_turnstile_enabled: data.portal_turnstile_enabled ? 1 : 0,
        }));
        configForm.post('/admin/settings', {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    const createSchoolYear = (e) => {
        e.preventDefault();
        syForm.post('/admin/school-years', {
            preserveScroll: true,
            onSuccess: () => syForm.reset(),
        });
    };

    return (
        <AppLayout title="System Configuration, Security & School Years">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <form
                    onSubmit={saveSettings}
                    className="rounded-xl bg-white border border-emerald-100 p-5 space-y-4"
                >
                    <h2 className="text-base font-bold text-slate-900">
                        Branding, Contacts, Security &amp; Retention
                    </h2>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            School Name
                        </label>
                        <input
                            type="text"
                            required
                            value={configForm.data.school_name}
                            onChange={(e) => configForm.setData('school_name', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        {configForm.errors.school_name && (
                            <p className="text-xs text-rose-600 mt-1">
                                {configForm.errors.school_name}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Receipt Header
                            </label>
                            <input
                                type="text"
                                value={configForm.data.receipt_header}
                                onChange={(e) =>
                                    configForm.setData('receipt_header', e.target.value)
                                }
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Receipt Footer
                            </label>
                            <input
                                type="text"
                                value={configForm.data.receipt_footer}
                                onChange={(e) =>
                                    configForm.setData('receipt_footer', e.target.value)
                                }
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            School Logo (Optional)
                        </label>
                        {settings?.school_logo && (
                            <img
                                src={`/storage/${settings.school_logo}`}
                                alt="School logo"
                                className="h-12 w-12 rounded-lg object-cover border border-slate-200 mb-2"
                            />
                        )}
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                                configForm.setData('school_logo', e.target.files?.[0] || null)
                            }
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-semibold file:text-emerald-700"
                        />
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                        <p className="text-xs font-bold uppercase text-slate-500">
                            Landing Footer Contacts &amp; Social Media
                        </p>
                        <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                Campus Address
                            </label>
                            <input
                                type="text"
                                value={configForm.data.school_address}
                                onChange={(e) =>
                                    configForm.setData('school_address', e.target.value)
                                }
                                placeholder="Supply Office, Main Campus, Rodriguez, Rizal"
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Cellphone
                                </label>
                                <input
                                    type="text"
                                    value={configForm.data.school_mobile}
                                    onChange={(e) =>
                                        configForm.setData('school_mobile', e.target.value)
                                    }
                                    placeholder="+63 917 000 0000"
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Telephone
                                </label>
                                <input
                                    type="text"
                                    value={configForm.data.school_telephone}
                                    onChange={(e) =>
                                        configForm.setData('school_telephone', e.target.value)
                                    }
                                    placeholder="(02) 8123-4567"
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    value={configForm.data.school_email}
                                    onChange={(e) =>
                                        configForm.setData('school_email', e.target.value)
                                    }
                                    placeholder="supplies@school.edu.ph"
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Facebook URL
                                </label>
                                <input
                                    type="url"
                                    value={configForm.data.social_facebook}
                                    onChange={(e) =>
                                        configForm.setData('social_facebook', e.target.value)
                                    }
                                    placeholder="https://facebook.com/..."
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Instagram URL
                                </label>
                                <input
                                    type="url"
                                    value={configForm.data.social_instagram}
                                    onChange={(e) =>
                                        configForm.setData('social_instagram', e.target.value)
                                    }
                                    placeholder="https://instagram.com/..."
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    WhatsApp URL
                                </label>
                                <input
                                    type="url"
                                    value={configForm.data.social_whatsapp}
                                    onChange={(e) =>
                                        configForm.setData('social_whatsapp', e.target.value)
                                    }
                                    placeholder="https://wa.me/639..."
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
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
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Max PIN Tries
                                </label>
                                <input
                                    type="number"
                                    min={3}
                                    max={20}
                                    value={configForm.data.portal_max_pin_attempts}
                                    onChange={(e) =>
                                        configForm.setData(
                                            'portal_max_pin_attempts',
                                            e.target.value
                                        )
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Lockout (min)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={1440}
                                    value={configForm.data.portal_lockout_minutes}
                                    onChange={(e) =>
                                        configForm.setData('portal_lockout_minutes', e.target.value)
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    PIN Expiry (days)
                                </label>
                                <input
                                    type="number"
                                    min={7}
                                    max={365}
                                    value={configForm.data.portal_pin_expiry_days}
                                    onChange={(e) =>
                                        configForm.setData('portal_pin_expiry_days', e.target.value)
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                                    Bin Retention (d)
                                </label>
                                <input
                                    type="number"
                                    min={1}
                                    max={365}
                                    value={configForm.data.recycle_bin_retention_days}
                                    onChange={(e) =>
                                        configForm.setData(
                                            'recycle_bin_retention_days',
                                            e.target.value
                                        )
                                    }
                                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                                />
                            </div>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={configForm.processing}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {configForm.processing ? 'Saving...' : 'Save System Settings'}
                    </button>
                </form>

                <div className="rounded-xl bg-white border border-emerald-100 p-5 space-y-5 h-fit">
                    <div>
                        <h2 className="text-base font-bold text-slate-900 mb-3">Add School Year</h2>
                        <form onSubmit={createSchoolYear} className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1">
                                    School Year Label
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="SY 2027-2028"
                                    value={syForm.data.name}
                                    onChange={(e) => syForm.setData('name', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                                />
                                {syForm.errors.name && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {syForm.errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                        Starts At
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={syForm.data.starts_at}
                                        onChange={(e) =>
                                            syForm.setData('starts_at', e.target.value)
                                        }
                                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-700 mb-1">
                                        Ends At
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={syForm.data.ends_at}
                                        onChange={(e) => syForm.setData('ends_at', e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                                    />
                                    {syForm.errors.ends_at && (
                                        <p className="text-xs text-rose-600 mt-1">
                                            {syForm.errors.ends_at}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={syForm.data.set_active}
                                    onChange={(e) => syForm.setData('set_active', e.target.checked)}
                                    className="rounded border-slate-300 text-emerald-600"
                                />
                                Immediately activate this School Year
                            </label>

                            <div>
                                <button
                                    type="submit"
                                    disabled={syForm.processing}
                                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                                >
                                    {syForm.processing ? 'Creating...' : 'Create School Year'}
                                </button>
                            </div>
                        </form>
                    </div>

                    <div className="pt-4 border-t border-slate-100">
                        <h3 className="text-sm font-bold text-slate-900 mb-2">
                            School Year Rollover &amp; Archive
                        </h3>
                        <div className="space-y-2">
                            {syPagination.paginatedItems.map((sy) => (
                                <div
                                    key={sy.id}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-xs"
                                >
                                    <div>
                                        <span className="font-bold text-slate-900">{sy.name}</span>
                                        <span className="text-slate-500 ml-2">
                                            {String(sy.starts_at).slice(0, 10)} →{' '}
                                            {String(sy.ends_at).slice(0, 10)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {sy.is_active ? (
                                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                                Active
                                            </span>
                                        ) : sy.is_archived ? (
                                            <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold">
                                                Archived
                                            </span>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.patch(
                                                            `/admin/school-years/${sy.id}/activate`,
                                                            {},
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                    className="rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-2.5 py-1 cursor-pointer"
                                                >
                                                    Activate
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.patch(
                                                            `/admin/school-years/${sy.id}/archive`,
                                                            {},
                                                            { preserveScroll: true }
                                                        )
                                                    }
                                                    className="rounded border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold px-2.5 py-1 cursor-pointer"
                                                >
                                                    Archive
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                        {schoolYears.length > 5 && (
                            <div className="mt-3 rounded-xl border border-emerald-100 overflow-hidden">
                                <ClientPagination
                                    pagination={syPagination}
                                    perPageOptions={[5, 10, 20]}
                                    itemLabel="school years"
                                    compact
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
