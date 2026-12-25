import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm, usePage } from '@inertiajs/react';
import {
    Filter,
    KeyRound,
    Lock,
    Mail,
    Phone,
    RotateCcw,
    Search,
    Shield,
    ShieldCheck,
    User,
    UserCog,
    UserPlus,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import CoreAccountRow from '../../../components/admin/CoreAccountRow';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../../../components/auth/PasswordStrengthIndicator';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function CoreAccountsIndex({ accounts = null, filters = {} }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const accountRows = Array.isArray(accounts) ? accounts : accounts?.data || [];
    const currentUserId = usePage().props.auth?.user?.id;
    const rowOffset = getRowOffset(accounts);

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [showPasswords, setShowPasswords] = useState(false);
    const firstRender = useRef(true);

    const roleOptions = useMemo(
        () => [
            { value: 'head', label: t('role.head') },
            { value: 'admin', label: t('role.admin') },
        ],
        [t]
    );

    const roleFilterOptions = useMemo(
        () => [{ value: '', label: t('admin.acc.all_roles') }, ...roleOptions],
        [roleOptions, t]
    );

    const statusFilterOptions = useMemo(
        () => [
            { value: '', label: t('admin.acc.all_statuses') },
            { value: 'active', label: t('head.cat.active') },
            { value: 'inactive', label: t('head.cat.inactive') },
        ],
        [t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }

        const timer = setTimeout(() => {
            router.get(
                '/admin/accounts',
                {
                    search: search || undefined,
                    role: roleFilter || undefined,
                    status: statusFilter || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);

        return () => clearTimeout(timer);
    }, [search, roleFilter, statusFilter]);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        contact_number: '',
        role: '',
        password: '',
        password_confirmation: '',
        override_pin: '',
    });

    const { isStrong } = evaluatePasswordStrength(data.password);
    const passwordsMatch =
        data.password_confirmation.length > 0 && data.password === data.password_confirmation;

    const submit = async (e) => {
        e.preventDefault();
        const selectedRole = roleOptions.find((r) => r.value === data.role)?.label || data.role;
        const ok = await confirm({
            title: t('admin.acc.confirm_create_title'),
            message: t('admin.acc.confirm_create_msg'),
            confirmLabel: t('admin.acc.create_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.stu.col_fullname'), value: data.name },
                { label: t('head.sup.email_label'), value: data.email },
                ...(data.contact_number
                    ? [{ label: t('admin.acc.contact_label'), value: data.contact_number }]
                    : []),
                { label: t('admin.acc.role_label'), value: selectedRole },
            ],
        });
        if (!ok) return;
        post('/admin/accounts', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowPasswords(false);
            },
        });
    };

    const hasFilters = Boolean(search || roleFilter || statusFilter);

    return (
        <AppLayout title="Core Account Management (Admin & Head)">
            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={UserPlus}
                    title={t('admin.acc.create_title')}
                    subtitle={t('admin.acc.create_sub')}
                    tone="blue"
                />
                <form onSubmit={submit} className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div>
                            <FieldLabel icon={User} required value={data.name} maxLength={255}>
                                {t('head.stu.col_fullname')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={255}
                                placeholder="Maria Clara Santos"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="ss-input"
                            />
                            {errors.name && (
                                <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Mail} required value={data.email} maxLength={255}>
                                {t('head.sup.email_label')}
                            </FieldLabel>
                            <input
                                type="email"
                                required
                                maxLength={255}
                                placeholder="name@school.edu.ph"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="ss-input"
                            />
                            {errors.email && (
                                <p className="text-xs text-rose-600 mt-1">{errors.email}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Phone} value={data.contact_number} maxLength={30}>
                                {t('admin.acc.contact_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={30}
                                pattern="[0-9+\-\s()]+"
                                placeholder={t('admin.acc.contact_placeholder')}
                                value={data.contact_number}
                                onChange={(e) => setData('contact_number', e.target.value)}
                                className="ss-input"
                            />
                            {errors.contact_number && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {errors.contact_number}
                                </p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Shield} required>
                                {t('admin.acc.role_label')}
                            </FieldLabel>
                            <PremiumSelect
                                required
                                searchable={false}
                                value={data.role}
                                onChange={(val) =>
                                    setData((prev) => ({
                                        ...prev,
                                        role: val,
                                        override_pin: val === 'head' ? prev.override_pin : '',
                                    }))
                                }
                                options={roleOptions}
                                placeholder={t('admin.acc.role_placeholder')}
                            />
                            {errors.role && (
                                <p className="text-xs text-rose-600 mt-1">{errors.role}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={Lock} required>
                                {t('auth.password')}
                            </FieldLabel>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                maxLength={255}
                                placeholder={t('head.staff.pw_placeholder')}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="ss-input"
                            />
                            {errors.password && (
                                <p className="text-xs text-rose-600 mt-1">{errors.password}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={ShieldCheck} required>
                                {t('auth.reset.confirm_password')}
                            </FieldLabel>
                            <input
                                type={showPasswords ? 'text' : 'password'}
                                required
                                maxLength={255}
                                placeholder={t('head.staff.pw_confirm_placeholder')}
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                        {data.role === 'head' && (
                            <div>
                                <FieldLabel icon={KeyRound} value={data.override_pin} maxLength={6}>
                                    {t('admin.acc.override_pin_label')}
                                </FieldLabel>
                                <input
                                    type={showPasswords ? 'text' : 'password'}
                                    inputMode="numeric"
                                    minLength={6}
                                    maxLength={6}
                                    pattern="[0-9]{6}"
                                    value={data.override_pin}
                                    onChange={(e) => setData('override_pin', e.target.value)}
                                    className="ss-input font-mono tracking-widest"
                                    placeholder="••••••"
                                />
                                {errors.override_pin && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {errors.override_pin}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={showPasswords}
                            onChange={(e) => setShowPasswords(e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        {t('auth.show_passwords')}
                    </label>

                    {(data.password.length > 0 || data.password_confirmation.length > 0) && (
                        <PasswordStrengthIndicator
                            password={data.password}
                            confirmation={data.password_confirmation}
                        />
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={processing || !isStrong || !passwordsMatch}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <UserPlus className="h-3.5 w-3.5" />
                            {processing ? t('head.staff.creating') : t('admin.acc.create_btn')}
                        </button>
                    </div>
                </form>
            </div>

            <div className="ss-card p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>{t('admin.acc.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('admin.acc.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Shield}>{t('admin.acc.role_label')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            clearable
                            value={roleFilter}
                            onChange={setRoleFilter}
                            options={roleFilterOptions}
                            placeholder={t('admin.acc.all_roles')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Filter}>{t('staff.req.col_status')}</FieldLabel>
                        <PremiumSelect
                            searchable={false}
                            clearable
                            value={statusFilter}
                            onChange={setStatusFilter}
                            options={statusFilterOptions}
                            placeholder={t('admin.acc.all_statuses')}
                        />
                    </div>
                </div>
            </div>

            <div className="ss-card overflow-hidden">
                <CardHeader
                    icon={UserCog}
                    title={t('admin.acc.list_title')}
                    subtitle={t('admin.acc.list_sub')}
                    tone="blue"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[700px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('admin.acc.col_account')}</th>
                                    <th>{t('admin.acc.contact_label')}</th>
                                    <th>{t('admin.acc.role_label')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {accountRows.map((acc, idx) => (
                                    <CoreAccountRow
                                        key={acc.id}
                                        account={acc}
                                        isSelf={acc.id === currentUserId}
                                        rowNumber={rowOffset + idx + 1}
                                    />
                                ))}
                                {accountRows.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="ss-td-empty">
                                            <EmptyState
                                                icon={UserCog}
                                                tone="blue"
                                                compact
                                                title={
                                                    hasFilters
                                                        ? t('admin.acc.empty_filter_title')
                                                        : t('admin.acc.empty_title')
                                                }
                                                description={
                                                    hasFilters
                                                        ? t('admin.acc.empty_filter_desc')
                                                        : t('admin.acc.empty_desc')
                                                }
                                                action={
                                                    hasFilters
                                                        ? {
                                                              label: t('head.prod.reset_filters'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
                                                                  setRoleFilter('');
                                                                  setStatusFilter('');
                                                              },
                                                          }
                                                        : null
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <ServerPagination paginator={accounts} itemLabel={t('admin.acc.item_label')} />
            </div>
        </AppLayout>
    );
}
