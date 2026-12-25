import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    FileText,
    Filter,
    FolderTree,
    Pencil,
    Plus,
    RotateCcw,
    Save,
    Search,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import FieldLabel from '../../../components/ui/FieldLabel';
import FieldError from '../../../components/ui/FieldError';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function CategoriesIndex({ categories = null, filters = {} }) {
    const { t } = usePreferences();
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const firstRender = useRef(true);
    const confirm = useConfirm();
    const categoryRows = Array.isArray(categories) ? categories : categories?.data || [];
    const rowOffset = getRowOffset(categories);

    const statusOptions = useMemo(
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
                '/head/inventory/categories',
                {
                    search: search || undefined,
                    status: statusFilter || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search, statusFilter]);

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: '',
        description: '',
        is_active: true,
    });

    const startEdit = (cat) => {
        setEditingId(cat.id);
        setData({
            name: cat.name,
            description: cat.description || '',
            is_active: !!cat.is_active,
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: editingId
                ? t('head.cat.confirm_update_title')
                : t('head.cat.confirm_create_title'),
            message: editingId
                ? t('head.cat.confirm_update_msg')
                : t('head.cat.confirm_create_msg'),
            confirmLabel: editingId ? t('head.cat.update_btn') : t('head.cat.create_btn'),
            tone: 'emerald',
            details: [{ label: t('head.prod.category_label'), value: data.name }],
        });
        if (!ok) return;
        if (editingId) {
            put(`/head/inventory/categories/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            post('/head/inventory/categories', {
                preserveScroll: true,
                onSuccess: () => reset(),
            });
        }
    };

    const archive = async (cat) => {
        const ok = await confirm({
            title: t('head.cat.archive_title'),
            message: t('head.cat.archive_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [{ label: t('head.prod.category_label'), value: cat.name }],
        });
        if (!ok) return;
        router.delete(`/head/inventory/categories/${cat.id}`, { preserveScroll: true });
    };

    const hasFilters = Boolean(search || statusFilter);

    return (
        <AppLayout title="Inventory Categories">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form onSubmit={submit} className="ss-card overflow-hidden h-fit">
                    <CardHeader
                        icon={FolderTree}
                        title={editingId ? t('head.cat.edit_title') : t('head.cat.add_title')}
                        subtitle={t('head.cat.form_sub')}
                        tone={editingId ? 'amber' : 'emerald'}
                    />
                    <div className="ss-card-body space-y-4">
                        <div>
                            <FieldLabel
                                icon={FolderTree}
                                required
                                value={data.name}
                                maxLength={120}
                            >
                                {t('head.cat.name_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={120}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                className="ss-input"
                                placeholder={t('head.cat.name_placeholder')}
                            />
                            {errors.name && (
                                <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                            )}
                        </div>

                        <div>
                            <FieldLabel icon={FileText} value={data.description} maxLength={500}>
                                {t('head.prod.desc_label')}
                            </FieldLabel>
                            <textarea
                                rows={3}
                                maxLength={500}
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder={t('head.cat.desc_placeholder')}
                                className="ss-textarea"
                            />
                            <FieldError message={errors.description} />
                        </div>

                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.is_active}
                                onChange={(e) => setData('is_active', e.target.checked)}
                                className="rounded border-slate-300 text-emerald-600"
                            />
                            {t('head.cat.active')}
                        </label>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="submit"
                                disabled={processing}
                                className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                {editingId ? (
                                    <Save className="h-3.5 w-3.5" />
                                ) : (
                                    <Plus className="h-3.5 w-3.5" />
                                )}
                                {processing
                                    ? t('staff.stock.saving')
                                    : editingId
                                      ? t('head.cat.update_btn')
                                      : t('head.cat.create_btn')}
                            </button>
                            {editingId && (
                                <button
                                    type="button"
                                    onClick={cancelEdit}
                                    className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    {t('common.cancel')}
                                </button>
                            )}
                        </div>
                    </div>
                </form>

                <div className="lg:col-span-2 space-y-4">
                    <div className="ss-card p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div>
                                <FieldLabel icon={Search}>{t('head.cat.search_label')}</FieldLabel>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t('head.cat.search_placeholder')}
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
                                    options={statusOptions}
                                    placeholder={t('admin.acc.all_statuses')}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="ss-card overflow-hidden">
                        <CardHeader
                            icon={FolderTree}
                            title={t('head.cat.list_title')}
                            subtitle={t('head.cat.list_sub')}
                            tone="emerald"
                        />
                        <div className="ss-card-body">
                            <div className="ss-table-wrap">
                                <table className="ss-table min-w-[560px]">
                                    <thead>
                                        <tr>
                                            <th className="ss-th-num">#</th>
                                            <th>{t('head.cat.col_name')}</th>
                                            <th>{t('head.cat.col_products')}</th>
                                            <th>{t('staff.req.col_status')}</th>
                                            <th className="ss-sticky-action-th">
                                                {t('pos.sales.col_actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {categoryRows.map((cat, idx) => (
                                            <tr key={cat.id}>
                                                <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-semibold text-slate-900">
                                                        {cat.name}
                                                    </div>
                                                    {cat.description && (
                                                        <div className="text-[11px] text-slate-500 ss-cell-clamp">
                                                            {cat.description}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 font-mono">
                                                    {cat.products_count ?? 0}
                                                </td>
                                                <td className="py-3 px-3 ss-td-nowrap">
                                                    <span
                                                        className={`px-2 py-0.5 rounded-full font-semibold ${
                                                            cat.is_active
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-slate-200 text-slate-600'
                                                        }`}
                                                    >
                                                        {cat.is_active
                                                            ? t('head.cat.active')
                                                            : t('head.cat.inactive')}
                                                    </span>
                                                </td>
                                                <td className="py-3 ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'edit',
                                                                label: t('head.cat.edit_action'),
                                                                icon: Pencil,
                                                                tone: 'default',
                                                                onClick: () => startEdit(cat),
                                                            },
                                                            {
                                                                key: 'archive',
                                                                label: t('head.prod.archive_btn'),
                                                                icon: Archive,
                                                                tone: 'rose',
                                                                onClick: () => archive(cat),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                        {categoryRows.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="ss-td-empty">
                                                    <EmptyState
                                                        icon={FolderTree}
                                                        tone="emerald"
                                                        title={t('head.cat.empty_title')}
                                                        description={t('head.cat.empty_desc')}
                                                        action={
                                                            hasFilters
                                                                ? {
                                                                      label: t(
                                                                          'head.prod.reset_filters'
                                                                      ),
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
                        <ServerPagination
                            paginator={categories}
                            itemLabel={t('head.cat.item_label')}
                        />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
