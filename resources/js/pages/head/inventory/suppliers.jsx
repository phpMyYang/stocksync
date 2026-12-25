import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    Building2,
    Filter,
    Mail,
    MapPin,
    Pencil,
    Phone,
    Plus,
    RotateCcw,
    Save,
    Search,
    Truck,
    User,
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

export default function SuppliersIndex({ suppliers = null, filters = {} }) {
    const { t } = usePreferences();
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const firstRender = useRef(true);
    const formRef = useRef(null);
    const confirm = useConfirm();
    const supplierRows = Array.isArray(suppliers) ? suppliers : suppliers?.data || [];
    const rowOffset = getRowOffset(suppliers);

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
                '/head/inventory/suppliers',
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
        contact_person: '',
        email: '',
        phone: '',
        address: '',
        is_active: true,
    });

    const startEdit = (sup) => {
        setEditingId(sup.id);
        setData({
            name: sup.name,
            contact_person: sup.contact_person || '',
            email: sup.email || '',
            phone: sup.phone || '',
            address: sup.address || '',
            is_active: !!sup.is_active,
        });
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const cancelEdit = () => {
        setEditingId(null);
        reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: editingId ? t('head.sup.confirm_update_title') : t('head.sup.confirm_add_title'),
            message: editingId ? t('head.sup.confirm_update_msg') : t('head.sup.confirm_add_msg'),
            confirmLabel: editingId ? t('head.sup.update_btn') : t('head.sup.add_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.sup.col_supplier'), value: data.name },
                ...(data.contact_person
                    ? [{ label: t('head.sup.contact_label'), value: data.contact_person }]
                    : []),
            ],
        });
        if (!ok) return;
        if (editingId) {
            put(`/head/inventory/suppliers/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            post('/head/inventory/suppliers', {
                preserveScroll: true,
                onSuccess: () => reset(),
            });
        }
    };

    const archive = async (sup) => {
        const ok = await confirm({
            title: t('head.sup.archive_title'),
            message: t('head.sup.archive_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [{ label: t('head.sup.col_supplier'), value: sup.name }],
        });
        if (!ok) return;
        router.delete(`/head/inventory/suppliers/${sup.id}`, { preserveScroll: true });
    };

    const hasFilters = Boolean(search || statusFilter);

    return (
        <AppLayout title="Supplier Directory">
            <div className="space-y-6">
                {/* Row 1: Supplier Form */}
                <form
                    ref={formRef}
                    onSubmit={submit}
                    className="ss-card overflow-hidden scroll-mt-24"
                >
                    <CardHeader
                        icon={Truck}
                        title={editingId ? t('head.sup.edit_title') : t('head.sup.add_title')}
                        subtitle={t('head.sup.form_sub')}
                        tone={editingId ? 'amber' : 'blue'}
                    />
                    <div className="ss-card-body space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                            <div>
                                <FieldLabel
                                    icon={Building2}
                                    required
                                    value={data.name}
                                    maxLength={150}
                                >
                                    {t('head.sup.name_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    maxLength={150}
                                    placeholder={t('head.sup.name_placeholder')}
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    className="ss-input"
                                />
                                {errors.name && (
                                    <p className="text-xs text-rose-600 mt-1">{errors.name}</p>
                                )}
                            </div>

                            <div>
                                <FieldLabel icon={User} value={data.contact_person} maxLength={120}>
                                    {t('head.sup.contact_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={120}
                                    placeholder={t('head.sup.contact_placeholder')}
                                    value={data.contact_person}
                                    onChange={(e) => setData('contact_person', e.target.value)}
                                    className="ss-input"
                                />
                                <FieldError message={errors.contact_person} />
                            </div>

                            <div>
                                <FieldLabel icon={Mail} value={data.email} maxLength={150}>
                                    {t('head.sup.email_label')}
                                </FieldLabel>
                                <input
                                    type="email"
                                    maxLength={150}
                                    placeholder="sales@supplier.com"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="ss-input"
                                />
                                <FieldError message={errors.email} />
                            </div>

                            <div>
                                <FieldLabel icon={Phone} value={data.phone} maxLength={40}>
                                    {t('head.sup.phone_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    maxLength={40}
                                    pattern="[0-9+\-\s()]+"
                                    placeholder="+63 917 000 0000"
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    className="ss-input"
                                />
                                <FieldError message={errors.phone} />
                            </div>
                        </div>

                        <div>
                            <FieldLabel icon={MapPin} value={data.address} maxLength={500}>
                                {t('head.sup.address_label')}
                            </FieldLabel>
                            <textarea
                                rows={2}
                                maxLength={500}
                                placeholder={t('head.sup.address_placeholder')}
                                value={data.address}
                                onChange={(e) => setData('address', e.target.value)}
                                className="ss-textarea"
                            />
                            <FieldError message={errors.address} />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                    className="rounded border-slate-300 text-emerald-600"
                                />
                                {t('head.sup.active_toggle')}
                            </label>

                            <div className="flex flex-wrap items-center gap-2">
                                {editingId && (
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={cancelEdit}
                                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        {t('common.cancel')}
                                    </button>
                                )}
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
                                          ? t('head.sup.update_btn')
                                          : t('head.sup.add_btn')}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>

                {/* Row 2: Filters & Registered Suppliers Table */}
                <div className="space-y-4">
                    <div className="ss-card p-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            <div className="sm:col-span-2">
                                <FieldLabel icon={Search}>{t('head.sup.search_label')}</FieldLabel>
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder={t('head.sup.search_placeholder')}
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
                            icon={Truck}
                            title={t('head.sup.list_title')}
                            subtitle={t('head.sup.list_sub')}
                            tone="blue"
                        />
                        <div className="ss-card-body">
                            <div className="ss-table-wrap">
                                <table className="ss-table min-w-[780px]">
                                    <thead>
                                        <tr>
                                            <th className="ss-th-num">#</th>
                                            <th>{t('head.sup.col_supplier')}</th>
                                            <th>{t('head.sup.address_label')}</th>
                                            <th>{t('head.sup.col_contact')}</th>
                                            <th className="text-center">
                                                {t('head.sup.col_deliveries')}
                                            </th>
                                            <th className="ss-sticky-action-th">
                                                {t('pos.sales.col_actions')}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {supplierRows.map((sup, idx) => (
                                            <tr key={sup.id} className="align-top">
                                                <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                                <td className="py-3 pr-3">
                                                    <div className="font-semibold text-slate-900">
                                                        <span>{sup.name}</span>
                                                        <span
                                                            title={
                                                                sup.is_active
                                                                    ? t('head.cat.active')
                                                                    : t('head.cat.inactive')
                                                            }
                                                            aria-label={
                                                                sup.is_active
                                                                    ? t('head.cat.active')
                                                                    : t('head.cat.inactive')
                                                            }
                                                            className={`ml-2 inline-block align-middle h-2.5 w-2.5 rounded-full shrink-0 ${
                                                                sup.is_active
                                                                    ? 'bg-emerald-500 ring-2 ring-emerald-500/25'
                                                                    : 'bg-rose-500 ring-2 ring-rose-500/25'
                                                            }`}
                                                        />
                                                    </div>
                                                    <div className="mt-1 text-[11px] text-slate-500 flex items-center gap-1.5">
                                                        <User className="h-3 w-3 text-slate-400 shrink-0" />
                                                        <span>{sup.contact_person || '-'}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 text-slate-600">
                                                    {sup.address ? (
                                                        <div
                                                            title={sup.address}
                                                            className="text-xs text-slate-600 ss-cell-clamp"
                                                        >
                                                            {sup.address}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400">-</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-slate-600 ss-td-wide whitespace-nowrap break-normal">
                                                    {sup.phone || sup.email ? (
                                                        <div className="space-y-1">
                                                            {sup.phone && (
                                                                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-700 whitespace-nowrap">
                                                                    <Phone className="h-3 w-3 text-emerald-600 shrink-0" />
                                                                    <span>{sup.phone}</span>
                                                                </div>
                                                            )}
                                                            {sup.email && (
                                                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 whitespace-nowrap">
                                                                    <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                                                                    <span className="whitespace-nowrap">
                                                                        {sup.email}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-400">-</span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-center font-mono font-semibold text-slate-700">
                                                    {sup.stock_movements_count ?? 0}
                                                </td>
                                                <td className="py-3 ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'edit',
                                                                label: t('head.sup.edit_action'),
                                                                icon: Pencil,
                                                                tone: 'default',
                                                                onClick: () => startEdit(sup),
                                                            },
                                                            {
                                                                key: 'archive',
                                                                label: t('head.prod.archive_btn'),
                                                                icon: Archive,
                                                                tone: 'rose',
                                                                onClick: () => archive(sup),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                        {supplierRows.length === 0 && (
                                            <tr>
                                                <td colSpan={6} className="ss-td-empty">
                                                    <EmptyState
                                                        icon={Truck}
                                                        tone="blue"
                                                        title={t('head.sup.empty_title')}
                                                        description={t('head.sup.empty_desc')}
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
                            paginator={suppliers}
                            itemLabel={t('head.sup.item_label')}
                        />
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
