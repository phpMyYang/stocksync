import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    ArchiveRestore,
    Calendar,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    Pencil,
    Plus,
    Save,
    Trash2,
    X,
} from 'lucide-react';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import FieldLabel from '../ui/FieldLabel';
import PremiumDatePicker from '../ui/PremiumDatePicker';
import ActionButtons from '../ui/ActionButtons';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';
import { formatDate } from '../../lib/format';

const shiftIsoDate = (iso, days) => {
    if (!iso) return '';
    const d = new Date(`${iso}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) return '';
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};

export default function SchoolYearManagerCard({ schoolYears = [] }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const syPagination = useClientPagination(schoolYears, 5, String(schoolYears.length));
    const [editingId, setEditingId] = useState(null);

    const syForm = useForm({
        name: '',
        starts_at: '',
        ends_at: '',
        set_active: false,
    });

    const editForm = useForm({
        name: '',
        starts_at: '',
        ends_at: '',
    });

    const startEdit = (sy) => {
        if (editingId === sy.id) {
            setEditingId(null);
            return;
        }
        setEditingId(sy.id);
        editForm.setData({
            name: sy.name || '',
            starts_at: String(sy.starts_at || '').slice(0, 10),
            ends_at: String(sy.ends_at || '').slice(0, 10),
        });
        editForm.clearErrors();
    };

    const submitEdit = async (e, sy) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('admin.sy.confirm_update_title'),
            message: t('admin.sy.confirm_update_msg'),
            confirmLabel: t('admin.sy.save_changes'),
            tone: 'blue',
            details: [
                { label: t('head.reports.sy_label'), value: editForm.data.name },
                {
                    label: t('head.reports.period_label').replace(':', ''),
                    value: `${editForm.data.starts_at} → ${editForm.data.ends_at}`,
                },
            ],
        });
        if (!ok) return;
        editForm.put(`/admin/school-years/${sy.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingId(null),
        });
    };

    const createSchoolYear = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: t('admin.sy.confirm_create_title'),
            message: syForm.data.set_active
                ? t('admin.sy.confirm_create_active_msg')
                : t('admin.sy.confirm_create_msg'),
            confirmLabel: t('admin.sy.create_btn'),
            tone: syForm.data.set_active ? 'amber' : 'emerald',
            details: [
                { label: t('head.reports.sy_label'), value: syForm.data.name },
                {
                    label: t('head.reports.period_label').replace(':', ''),
                    value: `${syForm.data.starts_at} → ${syForm.data.ends_at}`,
                },
            ],
        });
        if (!ok) return;
        syForm.post('/admin/school-years', {
            preserveScroll: true,
            onSuccess: () => syForm.reset(),
        });
    };

    const activateSchoolYear = async (sy) => {
        const ok = await confirm({
            title: t('admin.sy.confirm_activate_title'),
            message: t('admin.sy.confirm_activate_msg'),
            confirmLabel: t('admin.sy.confirm_activate_btn'),
            tone: 'amber',
            details: [{ label: t('head.reports.sy_label'), value: sy.name }],
        });
        if (!ok) return;
        router.patch(`/admin/school-years/${sy.id}/activate`, {}, { preserveScroll: true });
    };

    const archiveSchoolYear = async (sy) => {
        const ok = await confirm({
            title: t('admin.sy.confirm_archive_title'),
            message: t('admin.sy.confirm_archive_msg'),
            confirmLabel: t('admin.sy.confirm_archive_btn'),
            tone: 'rose',
            details: [{ label: t('head.reports.sy_label'), value: sy.name }],
        });
        if (!ok) return;
        router.patch(`/admin/school-years/${sy.id}/archive`, {}, { preserveScroll: true });
    };

    const unarchiveSchoolYear = async (sy) => {
        const ok = await confirm({
            title: t('admin.sy.confirm_unarchive_title'),
            message: t('admin.sy.confirm_unarchive_msg'),
            confirmLabel: t('admin.sy.unarchive_action'),
            tone: 'emerald',
            details: [{ label: t('head.reports.sy_label'), value: sy.name }],
        });
        if (!ok) return;
        router.patch(`/admin/school-years/${sy.id}/unarchive`, {}, { preserveScroll: true });
    };

    const deleteSchoolYear = async (sy) => {
        const ok = await confirm({
            title: t('admin.sy.confirm_delete_title'),
            message: t('admin.sy.confirm_delete_msg'),
            confirmLabel: t('admin.sy.delete_action'),
            tone: 'rose',
            details: [{ label: t('head.reports.sy_label'), value: sy.name }],
        });
        if (!ok) return;
        router.delete(`/admin/school-years/${sy.id}`, { preserveScroll: true });
    };

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={CalendarDays}
                title={t('admin.sy.add_title')}
                subtitle={t('admin.sy.add_sub')}
                tone="blue"
            />
            <div className="ss-card-body space-y-5">
                <form onSubmit={createSchoolYear} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        <div>
                            <FieldLabel
                                icon={Calendar}
                                required
                                value={syForm.data.name}
                                maxLength={50}
                            >
                                {t('admin.sy.label')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={50}
                                placeholder="SY 2027-2028"
                                value={syForm.data.name}
                                onChange={(e) => syForm.setData('name', e.target.value)}
                                className="ss-input"
                            />
                            {syForm.errors.name && (
                                <p className="text-xs text-rose-600 mt-1">{syForm.errors.name}</p>
                            )}
                        </div>
                        <div>
                            <FieldLabel icon={CalendarDays} required>
                                {t('head.free.starts_at')}
                            </FieldLabel>
                            <PremiumDatePicker
                                required
                                value={syForm.data.starts_at}
                                onChange={(val) => syForm.setData('starts_at', val)}
                                max={shiftIsoDate(syForm.data.ends_at, -1)}
                                placeholder={t('head.reports.date_from_placeholder')}
                            />
                        </div>
                        <div>
                            <FieldLabel icon={CalendarCheck} required>
                                {t('head.free.ends_at')}
                            </FieldLabel>
                            <PremiumDatePicker
                                required
                                value={syForm.data.ends_at}
                                onChange={(val) => syForm.setData('ends_at', val)}
                                min={shiftIsoDate(syForm.data.starts_at, 1)}
                                placeholder={t('head.reports.date_to_placeholder')}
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
                        {t('admin.sy.immediate_toggle')}
                    </label>

                    <div>
                        <button
                            type="submit"
                            disabled={syForm.processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {syForm.processing
                                ? t('head.staff.creating')
                                : t('admin.sy.create_btn')}
                        </button>
                    </div>
                </form>

                <div className="pt-4 border-t border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900 mb-2">
                        {t('admin.sy.rollover_heading')}
                    </h3>
                    <div className="space-y-2">
                        {syPagination.paginatedItems.map((sy) => {
                            const isEditing = editingId === sy.id;
                            return (
                                <div
                                    key={sy.id}
                                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs space-y-3"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-bold text-slate-900">
                                                {sy.name}
                                            </span>
                                            <span className="text-slate-500">
                                                {formatDate(sy.starts_at)} →{' '}
                                                {formatDate(sy.ends_at)}
                                            </span>
                                            {sy.is_active && (
                                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                                                    {t('head.cat.active')}
                                                </span>
                                            )}
                                            {sy.is_archived && !sy.is_active && (
                                                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 font-semibold">
                                                    {t('admin.sy.archived_badge')}
                                                </span>
                                            )}
                                        </div>

                                        <div className="inline-flex items-center justify-end gap-1.5">
                                            <ActionButtons
                                                maxInline={2}
                                                actions={[
                                                    {
                                                        key: 'edit',
                                                        label: isEditing
                                                            ? t('common.cancel')
                                                            : t('admin.sy.edit_action'),
                                                        icon: isEditing ? X : Pencil,
                                                        tone: 'blue',
                                                        onClick: () => startEdit(sy),
                                                    },
                                                    {
                                                        key: 'activate',
                                                        label: t('admin.sy.activate_action'),
                                                        icon: CheckCircle2,
                                                        tone: 'solidEmerald',
                                                        hidden: sy.is_active || sy.is_archived,
                                                        onClick: () => activateSchoolYear(sy),
                                                    },
                                                ]}
                                            />
                                            {!sy.is_active && (
                                                <ActionButtons
                                                    maxInline={0}
                                                    actions={[
                                                        {
                                                            key: 'archive',
                                                            label: t('admin.sy.archive_action'),
                                                            icon: Archive,
                                                            tone: 'default',
                                                            hidden: sy.is_archived,
                                                            onClick: () => archiveSchoolYear(sy),
                                                        },
                                                        {
                                                            key: 'unarchive',
                                                            label: t('admin.sy.unarchive_action'),
                                                            icon: ArchiveRestore,
                                                            tone: 'emerald',
                                                            hidden: !sy.is_archived,
                                                            onClick: () => unarchiveSchoolYear(sy),
                                                        },
                                                        {
                                                            key: 'delete',
                                                            label: t('admin.sy.delete_action'),
                                                            icon: Trash2,
                                                            tone: 'rose',
                                                            onClick: () => deleteSchoolYear(sy),
                                                        },
                                                    ]}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    {isEditing && (
                                        <form
                                            onSubmit={(e) => submitEdit(e, sy)}
                                            className="pt-3 border-t border-slate-100 space-y-2"
                                        >
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                                                <div>
                                                    <FieldLabel
                                                        icon={Calendar}
                                                        required
                                                        size="xs"
                                                        value={editForm.data.name}
                                                        maxLength={50}
                                                    >
                                                        {t('admin.sy.label')}
                                                    </FieldLabel>
                                                    <input
                                                        type="text"
                                                        required
                                                        maxLength={50}
                                                        value={editForm.data.name}
                                                        onChange={(e) =>
                                                            editForm.setData('name', e.target.value)
                                                        }
                                                        className="ss-input"
                                                    />
                                                </div>

                                                <div>
                                                    <FieldLabel
                                                        icon={CalendarDays}
                                                        required
                                                        size="xs"
                                                    >
                                                        {t('head.free.starts_at')}
                                                    </FieldLabel>
                                                    <PremiumDatePicker
                                                        required
                                                        value={editForm.data.starts_at}
                                                        onChange={(val) =>
                                                            editForm.setData('starts_at', val)
                                                        }
                                                        max={shiftIsoDate(
                                                            editForm.data.ends_at,
                                                            -1
                                                        )}
                                                    />
                                                </div>

                                                <div>
                                                    <FieldLabel
                                                        icon={CalendarCheck}
                                                        required
                                                        size="xs"
                                                    >
                                                        {t('head.free.ends_at')}
                                                    </FieldLabel>
                                                    <PremiumDatePicker
                                                        required
                                                        value={editForm.data.ends_at}
                                                        onChange={(val) =>
                                                            editForm.setData('ends_at', val)
                                                        }
                                                        min={shiftIsoDate(
                                                            editForm.data.starts_at,
                                                            1
                                                        )}
                                                    />
                                                </div>

                                                <div>
                                                    <button
                                                        type="submit"
                                                        disabled={editForm.processing}
                                                        className="ss-btn w-full bg-blue-600 hover:bg-blue-700 text-white"
                                                    >
                                                        <Save className="h-3.5 w-3.5" />
                                                        {editForm.processing
                                                            ? t('staff.stock.saving')
                                                            : t('admin.sy.save_changes')}
                                                    </button>
                                                </div>
                                            </div>

                                            {(editForm.errors.name ||
                                                editForm.errors.starts_at ||
                                                editForm.errors.ends_at) && (
                                                <div className="space-y-0.5 text-xs text-rose-600">
                                                    {editForm.errors.name && (
                                                        <p>{editForm.errors.name}</p>
                                                    )}
                                                    {editForm.errors.starts_at && (
                                                        <p>{editForm.errors.starts_at}</p>
                                                    )}
                                                    {editForm.errors.ends_at && (
                                                        <p>{editForm.errors.ends_at}</p>
                                                    )}
                                                </div>
                                            )}
                                        </form>
                                    )}
                                </div>
                            );
                        })}
                        {schoolYears.length === 0 && (
                            <EmptyState
                                icon={CalendarDays}
                                tone="blue"
                                compact
                                title={t('admin.sy.empty_title')}
                                description={t('admin.sy.empty_desc')}
                            />
                        )}
                    </div>
                    {schoolYears.length > 5 && (
                        <div className="mt-3 rounded-xl border border-emerald-100 overflow-hidden">
                            <ClientPagination
                                pagination={syPagination}
                                perPageOptions={[5, 10, 20]}
                                itemLabel={t('admin.sy.item_label')}
                                compact
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
