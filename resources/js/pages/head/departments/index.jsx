import { useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    Banknote,
    Building2,
    Copy,
    Hash,
    KeyRound,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Unlock,
    User,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import FieldError from '../../../components/ui/FieldError';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { formatCurrency } from '../../../lib/format';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function DepartmentsIndex({ departments = null, revealedPin = null }) {
    const { t } = usePreferences();
    const [editingId, setEditingId] = useState(null);
    const formRef = useRef(null);
    const confirm = useConfirm();
    const departmentRows = Array.isArray(departments) ? departments : departments?.data || [];
    const rowOffset = getRowOffset(departments);

    const form = useForm({
        name: '',
        code: '',
        contact_person: '',
        monthly_quota: '',
        custom_pin: '',
        is_active: true,
    });

    const startEdit = (dept) => {
        setEditingId(dept.id);
        form.setData({
            name: dept.name,
            code: dept.code,
            contact_person: dept.contact_person || '',
            monthly_quota: dept.monthly_quota !== null ? String(dept.monthly_quota) : '',
            custom_pin: '',
            is_active: !!dept.is_active,
        });
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelEdit = () => {
        setEditingId(null);
        form.reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: editingId
                ? t('head.dept.confirm_update_title')
                : t('head.dept.confirm_create_title'),
            message: editingId
                ? t('head.dept.confirm_update_msg')
                : t('head.dept.confirm_create_msg'),
            confirmLabel: editingId ? t('head.dept.update_btn') : t('head.dept.create_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.req.col_dept'), value: form.data.name },
                { label: t('head.dept.code_label'), value: form.data.code },
            ],
        });
        if (!ok) return;
        if (editingId) {
            form.put(`/head/departments/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            form.post('/head/departments', {
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
        }
    };

    const rotatePin = async (dept) => {
        const ok = await confirm({
            title: t('head.dept.rotate_title'),
            message: t('head.dept.rotate_msg'),
            confirmLabel: t('head.dept.rotate_pin'),
            tone: 'amber',
            details: [{ label: t('staff.req.col_dept'), value: `${dept.code} — ${dept.name}` }],
        });
        if (!ok) return;
        router.post(`/head/departments/${dept.id}/rotate-pin`, {}, { preserveScroll: true });
    };

    const unlockPin = async (dept) => {
        const ok = await confirm({
            title: t('head.dept.unlock_title'),
            message: t('head.dept.unlock_msg'),
            confirmLabel: t('head.dept.unlock_pin'),
            tone: 'amber',
            details: [{ label: t('staff.req.col_dept'), value: `${dept.code} — ${dept.name}` }],
        });
        if (!ok) return;
        router.post(`/head/departments/${dept.id}/unlock-pin`, {}, { preserveScroll: true });
    };

    const archiveDept = async (dept) => {
        const ok = await confirm({
            title: t('head.dept.archive_title'),
            message: t('head.dept.archive_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [{ label: t('staff.req.col_dept'), value: `${dept.code} — ${dept.name}` }],
        });
        if (!ok) return;
        router.delete(`/head/departments/${dept.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout title="Department Directory & Access PINs">
            {revealedPin && (
                <div className="mb-6 rounded-xl bg-emerald-600 text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
                    <div>
                        <p className="text-xs uppercase font-semibold text-emerald-100">
                            {t('head.dept.revealed_title', { dept: revealedPin.department })}
                        </p>
                        <p className="text-3xl font-mono font-extrabold tracking-widest mt-1">
                            {revealedPin.pin}
                        </p>
                        <p className="text-xs text-emerald-100 mt-1">
                            {t('head.dept.revealed_desc', { date: revealedPin.expires_at })}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(revealedPin.pin)}
                        className="ss-btn bg-white text-emerald-800 hover:bg-emerald-50 font-bold"
                    >
                        <Copy className="h-3.5 w-3.5" />
                        {t('head.dept.copy_pin')}
                    </button>
                </div>
            )}

            <div className="space-y-6">
                {/* Row 1: Register / Edit Department Form */}
                <form
                    ref={formRef}
                    onSubmit={submit}
                    className="ss-card overflow-hidden scroll-mt-24"
                >
                    <CardHeader
                        icon={Building2}
                        title={editingId ? t('head.dept.edit_title') : t('head.dept.add_title')}
                        subtitle={t('head.dept.form_sub')}
                        tone={editingId ? 'amber' : 'blue'}
                    />
                    <div className="ss-card-body space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                            <div className="sm:col-span-2">
                                <FieldLabel
                                    icon={Building2}
                                    required
                                    value={form.data.name}
                                    maxLength={150}
                                >
                                    {t('head.dept.name_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    maxLength={150}
                                    value={form.data.name}
                                    onChange={(e) => form.setData('name', e.target.value)}
                                    placeholder={t('head.dept.name_placeholder')}
                                    className="ss-input"
                                />
                                {form.errors.name && (
                                    <p className="text-xs text-rose-600 mt-1">{form.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <FieldLabel
                                    icon={Hash}
                                    required
                                    value={form.data.code}
                                    maxLength={30}
                                >
                                    {t('head.dept.code_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    maxLength={30}
                                    value={form.data.code}
                                    onChange={(e) => form.setData('code', e.target.value)}
                                    placeholder="REG"
                                    className="ss-input font-mono uppercase"
                                />
                                {form.errors.code && (
                                    <p className="text-xs text-rose-600 mt-1">{form.errors.code}</p>
                                )}
                            </div>

                            <div>
                                <FieldLabel icon={Banknote}>
                                    {t('head.dept.quota_label')}
                                </FieldLabel>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="10000000"
                                    value={form.data.monthly_quota}
                                    onChange={(e) => form.setData('monthly_quota', e.target.value)}
                                    placeholder={t('head.dept.quota_placeholder')}
                                    className="ss-input font-mono"
                                />
                                <FieldError message={form.errors.monthly_quota} />
                            </div>

                            <div className="sm:col-span-2">
                                <FieldLabel
                                    icon={User}
                                    value={form.data.contact_person}
                                    maxLength={120}
                                >
                                    {t('head.dept.contact_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={120}
                                    placeholder={t('head.dept.contact_placeholder')}
                                    value={form.data.contact_person}
                                    onChange={(e) => form.setData('contact_person', e.target.value)}
                                    className="ss-input"
                                />
                                <FieldError message={form.errors.contact_person} />
                            </div>

                            {!editingId && (
                                <div className="sm:col-span-2">
                                    <FieldLabel
                                        icon={KeyRound}
                                        value={form.data.custom_pin}
                                        maxLength={6}
                                    >
                                        {t('head.dept.custom_pin_label')}
                                    </FieldLabel>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        minLength={6}
                                        maxLength={6}
                                        pattern="[0-9]{6}"
                                        value={form.data.custom_pin}
                                        onChange={(e) => form.setData('custom_pin', e.target.value)}
                                        placeholder={t('head.dept.custom_pin_placeholder')}
                                        className="ss-input font-mono tracking-widest"
                                    />
                                    {form.errors.custom_pin && (
                                        <p className="text-xs text-rose-600 mt-1">
                                            {form.errors.custom_pin}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_active}
                                    onChange={(e) => form.setData('is_active', e.target.checked)}
                                    className="rounded border-slate-300 text-emerald-600"
                                />
                                {t('head.dept.active_toggle')}
                            </label>

                            <div className="flex flex-wrap items-center gap-2">
                                {editingId && (
                                    <button
                                        type="button"
                                        disabled={form.processing}
                                        onClick={cancelEdit}
                                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        {t('common.cancel')}
                                    </button>
                                )}
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    {editingId ? (
                                        <Save className="h-3.5 w-3.5" />
                                    ) : (
                                        <Plus className="h-3.5 w-3.5" />
                                    )}
                                    {form.processing
                                        ? t('staff.stock.saving')
                                        : editingId
                                          ? t('head.dept.update_btn')
                                          : t('head.dept.create_btn')}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>

                {/* Row 2: Registered Departments Table */}
                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Building2}
                        title={t('head.dept.list_title')}
                        subtitle={t('head.dept.list_sub')}
                        tone="blue"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[860px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>{t('staff.req.col_dept')}</th>
                                        <th>{t('head.dept.code_label')}</th>
                                        <th className="text-right">{t('head.dept.col_quota')}</th>
                                        <th>{t('head.dept.col_pin_security')}</th>
                                        <th className="text-center">
                                            {t('head.dept.col_requests')}
                                        </th>
                                        <th className="ss-sticky-action-th">
                                            {t('pos.sales.col_actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {departmentRows.map((d, idx) => (
                                        <tr key={d.id} className="align-top">
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-3 pr-3">
                                                <div className="font-semibold text-slate-900">
                                                    {d.name}
                                                </div>
                                                <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1.5">
                                                    <User className="h-3 w-3 text-slate-400 shrink-0" />
                                                    <span>
                                                        {d.contact_person ||
                                                            t('head.dept.no_contact')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3 px-3 ss-td-wide whitespace-nowrap break-normal">
                                                <span className="inline-block px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200/80 font-mono text-[11px] font-bold text-emerald-800 uppercase whitespace-nowrap">
                                                    {d.code}
                                                </span>
                                            </td>
                                            <td className="py-3 px-3 text-right font-mono ss-td-wide whitespace-nowrap break-normal">
                                                {d.monthly_quota !== null &&
                                                d.monthly_quota !== '' ? (
                                                    <span className="font-semibold text-slate-800">
                                                        {formatCurrency(d.monthly_quota)}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400 font-sans text-[11px]">
                                                        {t('head.dept.no_quota')}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 ss-td-wide whitespace-nowrap break-normal">
                                                {d.is_locked ? (
                                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 font-semibold whitespace-nowrap">
                                                        {t('head.dept.locked_until', {
                                                            date: d.pin_locked_until,
                                                        })}
                                                    </span>
                                                ) : d.is_pin_expired ? (
                                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold whitespace-nowrap">
                                                        {t('head.dept.pin_expired')}
                                                    </span>
                                                ) : (
                                                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold whitespace-nowrap">
                                                        {t('head.dept.valid_until', {
                                                            date: d.pin_expires_at || '-',
                                                        })}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 text-center font-mono font-semibold text-slate-700 ss-td-wide whitespace-nowrap break-normal">
                                                {d.requisitions_count}
                                            </td>
                                            <td className="py-3 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'rotate',
                                                            label: t('head.dept.rotate_pin'),
                                                            icon: RefreshCw,
                                                            tone: 'emerald',
                                                            onClick: () => rotatePin(d),
                                                        },
                                                        {
                                                            key: 'unlock',
                                                            label: t('head.dept.unlock_pin'),
                                                            icon: Unlock,
                                                            tone: 'amber',
                                                            hidden: !d.is_locked,
                                                            onClick: () => unlockPin(d),
                                                        },
                                                        {
                                                            key: 'edit',
                                                            label: t('head.dept.edit_action'),
                                                            icon: Pencil,
                                                            tone: 'default',
                                                            onClick: () => startEdit(d),
                                                        },
                                                        {
                                                            key: 'archive',
                                                            label: t('head.prod.archive_btn'),
                                                            icon: Archive,
                                                            tone: 'rose',
                                                            onClick: () => archiveDept(d),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {departmentRows.length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Building2}
                                                    tone="blue"
                                                    title={t('head.dept.empty_title')}
                                                    description={t('head.dept.empty_desc')}
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination
                        paginator={departments}
                        itemLabel={t('head.dept.item_label')}
                    />
                </div>
            </div>
        </AppLayout>
    );
}
