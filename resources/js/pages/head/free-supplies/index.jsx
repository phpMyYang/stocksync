import { useMemo, useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import {
    Calendar,
    CalendarCheck,
    FileText,
    Gift,
    GraduationCap,
    Hash,
    Package,
    Plus,
    Rocket,
    Save,
    Trash2,
    X,
    Users,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import FieldError from '../../../components/ui/FieldError';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import PremiumDatePicker from '../../../components/ui/PremiumDatePicker';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import CampaignProgressCard from '../../../components/free-supplies/CampaignProgressCard';
import CampaignClaimsModal from '../../../components/free-supplies/CampaignClaimsModal';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

export default function FreeSupplyCampaignsIndex({
    campaigns = null,
    kitProducts = [],
    gradeLevels = [],
    activeSchoolYear = null,
}) {
    const { t } = usePreferences();
    const pageErrors = usePage().props.errors || {};
    const campaignRows = Array.isArray(campaigns) ? campaigns : campaigns?.data || [];
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [targetGrade, setTargetGrade] = useState('');
    const [targetSection, setTargetSection] = useState('');
    const [startsAt, setStartsAt] = useState('');
    const [endsAt, setEndsAt] = useState('');
    const [selectedProdId, setSelectedProdId] = useState('');
    const [qtyPerStudent, setQtyPerStudent] = useState('1');
    const [kitItems, setKitItems] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [editingCampaignId, setEditingCampaignId] = useState(null);
    const [claimsCampaign, setClaimsCampaign] = useState(null);
    const confirm = useConfirm();

    const kitProductOptions = useMemo(
        () =>
            kitProducts.map((p) => ({
                value: p.id,
                label: p.name,
                sublabel: `SKU: ${p.sku}`,
                badge: `${p.stock_quantity} ${p.unit_of_measure}`,
                keywords: `${p.sku} ${p.unit_of_measure}`,
            })),
        [kitProducts]
    );

    const addKitItem = () => {
        if (!selectedProdId || Number(qtyPerStudent) < 1) return;
        const prod = kitProducts.find((p) => p.id === selectedProdId);
        if (!prod) return;

        setKitItems((prev) => {
            const exists = prev.find((i) => i.product_id === prod.id);
            if (exists) {
                return prev.map((i) =>
                    i.product_id === prod.id
                        ? {
                              ...i,
                              quantity_per_student: i.quantity_per_student + Number(qtyPerStudent),
                          }
                        : i
                );
            }
            return [
                ...prev,
                {
                    product_id: prod.id,
                    name: prod.name,
                    unit: prod.unit_of_measure,
                    quantity_per_student: Number(qtyPerStudent),
                },
            ];
        });
        setQtyPerStudent('1');
    };

    const removeKitItem = (productId) => {
        setKitItems((prev) => prev.filter((i) => i.product_id !== productId));
    };

    const startEditCampaign = (c) => {
        setEditingCampaignId(c.id);
        setName(c.name || '');
        setDescription(c.description || '');
        setTargetGrade(c.target_grade_level || '');
        setTargetSection(c.target_section || '');
        setStartsAt(c.starts_at || '');
        setEndsAt(c.ends_at || '');
        setKitItems(
            (c.items || []).map((i) => ({
                product_id: i.product_id,
                name: i.name,
                unit: i.unit || 'pcs',
                quantity_per_student: Number(i.quantity_per_student || 1),
            }))
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const cancelEditCampaign = () => {
        setEditingCampaignId(null);
        setName('');
        setDescription('');
        setTargetGrade('');
        setTargetSection('');
        setStartsAt('');
        setEndsAt('');
        setSelectedProdId('');
        setKitItems([]);
    };
    const createCampaign = async (e) => {
        e.preventDefault();
        if (!name.trim() || kitItems.length === 0) return;

        const ok = await confirm({
            title: t('head.free.confirm_launch_title'),
            message: t('head.free.confirm_launch_msg'),
            confirmLabel: t('head.free.confirm_launch_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.free.col_campaign'), value: name },
                {
                    label: t('head.free.target_label'),
                    value: targetGrade || t('head.free.all_grades'),
                },
                {
                    label: t('head.free.kit_items_label'),
                    value: t('head.bar.products_val', { count: kitItems.length }),
                },
            ],
        });
        if (!ok) return;

        const payload = {
            name,
            description: description || null,
            target_grade_level: targetGrade || null,
            target_section: targetSection || null,
            starts_at: startsAt || null,
            ends_at: endsAt || null,
            is_active: true,
            items: kitItems.map((i) => ({
                product_id: i.product_id,
                quantity_per_student: i.quantity_per_student,
            })),
        };

        setSubmitting(true);
        const method = editingCampaignId ? 'put' : 'post';
        const url = editingCampaignId
            ? `/head/free-supplies/${editingCampaignId}`
            : '/head/free-supplies';

        router[method](url, payload, {
            preserveScroll: true,
            onSuccess: () => cancelEditCampaign(),
            onFinish: () => setSubmitting(false),
        });
    };

    const toggleCampaign = async (c) => {
        const ok = await confirm({
            title: c.is_active
                ? t('head.free.confirm_pause_title')
                : t('head.free.confirm_resume_title'),
            message: c.is_active
                ? t('head.free.confirm_pause_msg')
                : t('head.free.confirm_resume_msg'),
            confirmLabel: c.is_active ? t('head.free.pause_btn') : t('head.free.resume_btn'),
            tone: c.is_active ? 'amber' : 'emerald',
            details: [{ label: t('staff.free.col_campaign'), value: c.name }],
        });
        if (!ok) return;
        router.patch(`/head/free-supplies/${c.id}/toggle`, {}, { preserveScroll: true });
    };

    const archiveCampaign = async (c) => {
        const ok = await confirm({
            title: t('head.free.confirm_archive_title'),
            message: t('head.free.confirm_archive_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [{ label: t('staff.free.col_campaign'), value: c.name }],
        });
        if (!ok) return;
        router.delete(`/head/free-supplies/${c.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout title="Free Student Supplies Campaigns & Progress Tracker">
            <form onSubmit={createCampaign} className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={Gift}
                    title={t('head.free.form_title')}
                    subtitle={t('head.free.form_sub')}
                    tone="emerald"
                    action={
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                            {activeSchoolYear?.name || t('head.free.no_active_sy')}
                        </span>
                    }
                />

                <div className="ss-card-body space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="lg:col-span-2">
                            <FieldLabel icon={Gift} required value={name} maxLength={150}>
                                {t('head.free.name_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={150}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={t('head.free.name_placeholder')}
                                className="ss-input"
                            />
                            <FieldError message={pageErrors.name} />
                        </div>
                        <div>
                            <FieldLabel icon={GraduationCap} value={targetGrade} maxLength={50}>
                                {t('head.free.target_grade')}
                            </FieldLabel>
                            <input
                                list="grade-levels-list"
                                maxLength={50}
                                value={targetGrade}
                                onChange={(e) => setTargetGrade(e.target.value)}
                                placeholder={t('head.free.target_grade_placeholder')}
                                className="ss-input"
                            />
                            <datalist id="grade-levels-list">
                                {gradeLevels.map((g) => (
                                    <option key={g} value={g} />
                                ))}
                            </datalist>
                            <FieldError message={pageErrors.target_grade_level} />
                        </div>
                        <div>
                            <FieldLabel icon={Users} value={targetSection} maxLength={80}>
                                {t('head.free.target_section')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={80}
                                value={targetSection}
                                onChange={(e) => setTargetSection(e.target.value)}
                                placeholder={t('head.free.target_section_placeholder')}
                                className="ss-input"
                            />
                            <FieldError message={pageErrors.target_section} />
                        </div>
                        <div className="lg:col-span-2">
                            <FieldLabel icon={FileText} value={description} maxLength={500}>
                                {t('head.prod.desc_label')}
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={500}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={t('head.free.desc_placeholder')}
                                className="ss-input"
                            />
                            <FieldError message={pageErrors.description} />
                        </div>
                        <div>
                            <FieldLabel icon={Calendar}>{t('head.free.starts_at')}</FieldLabel>
                            <PremiumDatePicker
                                value={startsAt}
                                onChange={setStartsAt}
                                max={endsAt || ''}
                                placeholder={t('head.reports.date_from_placeholder')}
                            />
                            <FieldError message={pageErrors.starts_at} />
                        </div>
                        <div>
                            <FieldLabel icon={CalendarCheck}>{t('head.free.ends_at')}</FieldLabel>
                            <PremiumDatePicker
                                value={endsAt}
                                onChange={setEndsAt}
                                min={startsAt || ''}
                                placeholder={t('head.reports.date_to_placeholder')}
                            />
                            <FieldError message={pageErrors.ends_at} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end pt-3 border-t border-slate-100">
                        <div className="sm:col-span-7">
                            <FieldLabel icon={Package} required>
                                {t('head.free.kit_item_label')}
                            </FieldLabel>
                            <PremiumSelect
                                searchable
                                value={selectedProdId}
                                onChange={setSelectedProdId}
                                options={kitProductOptions}
                                placeholder={t('head.free.kit_item_placeholder')}
                                searchPlaceholder={t('head.free.kit_item_search')}
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <FieldLabel icon={Hash} required>
                                {t('head.free.qty_per_student')}
                            </FieldLabel>
                            <input
                                type="number"
                                min="1"
                                max="100"
                                placeholder="1"
                                value={qtyPerStudent}
                                onChange={(e) => setQtyPerStudent(e.target.value)}
                                className="ss-input font-mono"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <button
                                type="button"
                                disabled={kitProducts.length === 0 || !selectedProdId}
                                onClick={addKitItem}
                                className="ss-btn w-full border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                {t('head.free.add_to_kit')}
                            </button>
                        </div>
                    </div>

                    {kitItems.length > 0 && (
                        <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                            {kitItems.map((item) => (
                                <div
                                    key={item.product_id}
                                    className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                                >
                                    <span>
                                        <strong>{item.name}</strong> —{' '}
                                        {t('head.free.per_student', {
                                            qty: item.quantity_per_student,
                                            unit: item.unit,
                                        })}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => removeKitItem(item.product_id)}
                                        title={t('staff.req.remove_item')}
                                        aria-label={`${t('staff.req.remove_item')}: ${item.name}`}
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer shrink-0"
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <FieldError message={pageErrors.items} />

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="submit"
                            disabled={submitting || kitItems.length === 0}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {editingCampaignId ? (
                                <Save className="h-3.5 w-3.5" />
                            ) : (
                                <Rocket className="h-3.5 w-3.5" />
                            )}
                            {submitting
                                ? t('staff.stock.saving')
                                : editingCampaignId
                                  ? 'Update Campaign'
                                  : t('head.free.launch_btn')}
                        </button>
                        {editingCampaignId && (
                            <button
                                type="button"
                                onClick={cancelEditCampaign}
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('common.cancel')}
                            </button>
                        )}
                    </div>
                </div>
            </form>

            <div className="space-y-5">
                {campaignRows.map((c) => (
                    <CampaignProgressCard
                        key={c.id}
                        campaign={c}
                        onEdit={startEditCampaign}
                        onViewClaims={setClaimsCampaign}
                        onToggle={toggleCampaign}
                        onArchive={archiveCampaign}
                    />
                ))}
                {campaignRows.length === 0 && (
                    <div className="ss-card p-6">
                        <EmptyState
                            icon={Gift}
                            tone="emerald"
                            title={t('head.free.empty_title')}
                            description={t('head.free.empty_desc')}
                            action={{
                                label: t('head.free.open_catalog'),
                                icon: Package,
                                variant: 'secondary',
                                href: '/head/inventory/products',
                            }}
                        />
                    </div>
                )}
            </div>

            <div className="mt-5 ss-card overflow-hidden">
                <ServerPagination
                    paginator={campaigns}
                    perPageOptions={[5, 10, 15, 25]}
                    itemLabel={t('staff.free.item_campaigns')}
                />
            </div>
            <CampaignClaimsModal
                campaign={claimsCampaign}
                onClose={() => setClaimsCampaign(null)}
            />
        </AppLayout>
    );
}
