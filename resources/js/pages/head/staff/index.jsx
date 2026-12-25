import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Filter,
    Lock,
    Mail,
    Phone,
    RotateCcw,
    Search,
    ShieldCheck,
    User,
    UserPlus,
    Users,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import StaffMemberRow, { STAFF_PERMISSION_FIELDS } from '../../../components/head/StaffMemberRow';
import PasswordStrengthIndicator, {
    evaluatePasswordStrength,
} from '../../../components/auth/PasswordStrengthIndicator';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function StaffIndex({ staffMembers = null, filters = {} }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const staffRows = Array.isArray(staffMembers) ? staffMembers : staffMembers?.data || [];
    const rowOffset = getRowOffset(staffMembers);

    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [showPasswords, setShowPasswords] = useState(false);
    const firstRender = useRef(true);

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
            return undefined;
        }

        const timer = setTimeout(() => {
            router.get(
                '/head/staff',
                {
                    search: search || undefined,
                    status: statusFilter || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);

        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        contact_number: '',
        password: '',
        password_confirmation: '',
        can_access_pos: false,
        can_release_free_supplies: false,
        can_release_dept_requisitions: false,
        can_encode_dept_requisitions: false,
        can_stock_in: false,
    });

    const { isStrong } = evaluatePasswordStrength(data.password);
    const passwordsMatch =
        data.password_confirmation.length > 0 && data.password === data.password_confirmation;

    const createStaff = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('head.staff.confirm_create_title'),
            message: t('head.staff.confirm_create_msg'),
            confirmLabel: t('head.staff.create_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.stu.col_fullname'), value: data.name },
                { label: t('head.sup.email_label'), value: data.email },
                ...(data.contact_number
                    ? [{ label: t('admin.acc.contact_label'), value: data.contact_number }]
                    : []),
            ],
        });
        if (!ok) return;
        post('/head/staff', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowPasswords(false);
            },
        });
    };

    const hasFilters = Boolean(search || statusFilter);

    return (
        <AppLayout title="Staff & Module Permission Matrix">
            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={UserPlus}
                    title={t('head.staff.create_title')}
                    subtitle={t('head.staff.create_sub')}
                    tone="blue"
                />
                <form onSubmit={createStaff} className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div>
                            <FieldLabel icon={User} required value={data.name} maxLength={255}>
                                {t('head.stu.col_fullname')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={255}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="ss-input"
                                placeholder="Juan Dela Cruz"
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
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="ss-input"
                                placeholder="juan@stocksync.local"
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
                                value={data.contact_number}
                                onChange={(e) => setData('contact_number', e.target.value)}
                                className="ss-input"
                                placeholder={t('admin.acc.contact_placeholder')}
                            />
                            {errors.contact_number && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {errors.contact_number}
                                </p>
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
                        <p className="text-xs font-semibold text-slate-600 mb-2">
                            {t('head.staff.initial_perms')}
                        </p>
                        <div className="flex flex-wrap gap-3">
                            {STAFF_PERMISSION_FIELDS.map((field) => (
                                <label
                                    key={field.key}
                                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={!!data[field.key]}
                                        onChange={(e) => setData(field.key, e.target.checked)}
                                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                    />
                                    {t(field.labelKey)}
                                </label>
                            ))}
                        </div>
                    </div>

                    <div>
                        <button
                            type="submit"
                            disabled={processing || !isStrong || !passwordsMatch}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <UserPlus className="h-3.5 w-3.5" />
                            {processing ? t('head.staff.creating') : t('head.staff.create_btn')}
                        </button>
                    </div>
                </form>
            </div>

            <div className="ss-card p-4 mb-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                        <FieldLabel icon={Search}>{t('head.staff.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('head.staff.search_placeholder')}
                            className="ss-input"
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
                    icon={Users}
                    title={t('head.staff.matrix_title')}
                    subtitle={t('head.staff.matrix_sub')}
                    tone="blue"
                />
                <div className="ss-card-body">
                    <div className="ss-table-wrap">
                        <table className="ss-table min-w-[820px]">
                            <thead>
                                <tr>
                                    <th className="ss-th-num">#</th>
                                    <th>{t('head.staff.col_member')}</th>
                                    <th>{t('admin.acc.contact_label')}</th>
                                    <th>{t('head.staff.col_toggles')}</th>
                                    <th className="ss-sticky-action-th">
                                        {t('pos.sales.col_actions')}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {staffRows.map((member, idx) => (
                                    <StaffMemberRow
                                        key={member.id}
                                        member={member}
                                        rowNumber={rowOffset + idx + 1}
                                    />
                                ))}
                                {staffRows.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="ss-td-empty">
                                            <EmptyState
                                                icon={Users}
                                                tone="blue"
                                                title={
                                                    hasFilters
                                                        ? t('head.staff.empty_filter_title')
                                                        : t('head.staff.empty_title')
                                                }
                                                description={
                                                    hasFilters
                                                        ? t('head.staff.empty_filter_desc')
                                                        : t('head.staff.empty_desc')
                                                }
                                                action={
                                                    hasFilters
                                                        ? {
                                                              label: t('head.prod.reset_filters'),
                                                              icon: RotateCcw,
                                                              variant: 'outline',
                                                              onClick: () => {
                                                                  setSearch('');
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
                <ServerPagination paginator={staffMembers} itemLabel={t('head.staff.item_label')} />
            </div>
        </AppLayout>
    );
}
