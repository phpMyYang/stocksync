import { useMemo, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import {
    Archive,
    Calendar,
    CalendarCheck,
    FileText,
    Gift,
    GraduationCap,
    Hash,
    Package,
    Pause,
    Play,
    Plus,
    Rocket,
    Trash2,
    Users,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import PremiumDatePicker from '../../../components/ui/PremiumDatePicker';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function FreeSupplyCampaignsIndex({
    campaigns = null,
    kitProducts = [],
    gradeLevels = [],
    activeSchoolYear = null,
}) {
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

    const createCampaign = async (e) => {
        e.preventDefault();
        if (!name.trim() || kitItems.length === 0) return;

        const ok = await confirm({
            title: 'Launch Free Supplies Campaign?',
            message: 'Eligible students in the active School Year will be able to claim this kit.',
            confirmLabel: 'Launch Campaign',
            tone: 'emerald',
            details: [
                { label: 'Campaign', value: name },
                { label: 'Target', value: targetGrade || 'All Grades' },
                { label: 'Kit Items', value: `${kitItems.length} product(s)` },
            ],
        });
        if (!ok) return;

        setSubmitting(true);
        router.post(
            '/head/free-supplies',
            {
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
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setName('');
                    setDescription('');
                    setTargetGrade('');
                    setTargetSection('');
                    setStartsAt('');
                    setEndsAt('');
                    setSelectedProdId('');
                    setKitItems([]);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const toggleCampaign = async (c) => {
        const ok = await confirm({
            title: c.is_active ? 'Pause Free Supply Campaign?' : 'Resume Free Supply Campaign?',
            message: c.is_active
                ? 'Staff will no longer see this campaign for new releases while paused.'
                : 'This campaign will become active again for eligible student releases.',
            confirmLabel: c.is_active ? 'Pause Campaign' : 'Resume Campaign',
            tone: c.is_active ? 'amber' : 'emerald',
            details: [{ label: 'Campaign', value: c.name }],
        });
        if (!ok) return;
        router.patch(`/head/free-supplies/${c.id}/toggle`, {}, { preserveScroll: true });
    };

    const archiveCampaign = async (c) => {
        const ok = await confirm({
            title: 'Archive Campaign to Recycle Bin?',
            message: 'This campaign will be moved to the Recycle Bin.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [{ label: 'Campaign', value: c.name }],
        });
        if (!ok) return;
        router.delete(`/head/free-supplies/${c.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout title="Free Student Supplies Campaigns & Progress Tracker">
            <form onSubmit={createCampaign} className="ss-card p-5 mb-6 space-y-4">
                <CardHeader
                    icon={Gift}
                    title="Build Free Supply Kit Campaign"
                    tone="emerald"
                    bordered={false}
                    action={
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800">
                            {activeSchoolYear?.name || 'No Active SY'}
                        </span>
                    }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="lg:col-span-2">
                        <FieldLabel icon={Gift} required value={name} maxLength={150}>
                            Campaign Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={150}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., SY 2026-2027 Grade 11 Starter Kit"
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={GraduationCap} value={targetGrade} maxLength={50}>
                            Target Grade
                        </FieldLabel>
                        <input
                            list="grade-levels-list"
                            maxLength={50}
                            value={targetGrade}
                            onChange={(e) => setTargetGrade(e.target.value)}
                            placeholder="All Grades (blank = all)"
                            className="ss-input"
                        />
                        <datalist id="grade-levels-list">
                            {gradeLevels.map((g) => (
                                <option key={g} value={g} />
                            ))}
                        </datalist>
                    </div>
                    <div>
                        <FieldLabel icon={Users} value={targetSection} maxLength={80}>
                            Target Section
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={80}
                            value={targetSection}
                            onChange={(e) => setTargetSection(e.target.value)}
                            placeholder="All Sections"
                            className="ss-input"
                        />
                    </div>
                    <div className="lg:col-span-2">
                        <FieldLabel icon={FileText} value={description} maxLength={500}>
                            Description
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={500}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief notes about this distribution kit..."
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Calendar}>Starts At</FieldLabel>
                        <PremiumDatePicker
                            value={startsAt}
                            onChange={setStartsAt}
                            max={endsAt || ''}
                            placeholder="Select start date..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={CalendarCheck}>Ends At</FieldLabel>
                        <PremiumDatePicker
                            value={endsAt}
                            onChange={setEndsAt}
                            min={startsAt || ''}
                            placeholder="Select end date..."
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end pt-3 border-t border-slate-100">
                    <div className="sm:col-span-7">
                        <FieldLabel icon={Package} required>
                            Free Student Kit Item (from Master Catalog)
                        </FieldLabel>
                        <PremiumSelect
                            searchable
                            value={selectedProdId}
                            onChange={setSelectedProdId}
                            options={kitProductOptions}
                            placeholder="Select kit item..."
                            searchPlaceholder="Search kit item or SKU..."
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <FieldLabel icon={Hash} required>
                            Qty / Student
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
                            Add to Kit
                        </button>
                    </div>
                </div>

                {kitItems.length > 0 && (
                    <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
                        {kitItems.map((item) => (
                            <div
                                key={item.product_id}
                                className="px-3.5 py-2.5 flex items-center justify-between"
                            >
                                <span>
                                    <strong>{item.name}</strong> — {item.quantity_per_student}{' '}
                                    {item.unit} per student
                                </span>
                                <button
                                    type="button"
                                    onClick={() => removeKitItem(item.product_id)}
                                    title="Remove item"
                                    aria-label={`Remove ${item.name}`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={submitting || kitItems.length === 0 || !name.trim()}
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                    <Rocket className="h-3.5 w-3.5" />
                    {submitting ? 'Creating Campaign...' : 'Launch Free Supplies Campaign'}
                </button>
            </form>

            <div className="space-y-5">
                {campaignRows.map((c) => {
                    const prog = c.progress || {};
                    return (
                        <div key={c.id} className="ss-card p-5 space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-base font-bold text-slate-900">
                                            {c.name}
                                        </h3>
                                        <span
                                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                                c.is_active
                                                    ? 'bg-emerald-100 text-emerald-800'
                                                    : 'bg-slate-200 text-slate-600'
                                            }`}
                                        >
                                            {c.is_active ? 'Active' : 'Paused'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        {c.school_year} · Target:{' '}
                                        {c.target_grade_level || 'All Grades'}
                                        {c.target_section ? ` (${c.target_section})` : ''}
                                    </p>
                                </div>

                                <ActionButtons
                                    actions={[
                                        {
                                            key: 'toggle',
                                            label: c.is_active
                                                ? 'Pause Campaign'
                                                : 'Resume Campaign',
                                            icon: c.is_active ? Pause : Play,
                                            tone: c.is_active ? 'amber' : 'emerald',
                                            onClick: () => toggleCampaign(c),
                                        },
                                        {
                                            key: 'archive',
                                            label: 'Archive Campaign',
                                            icon: Archive,
                                            tone: 'rose',
                                            onClick: () => archiveCampaign(c),
                                        },
                                    ]}
                                />
                            </div>

                            <div className="flex flex-wrap gap-2 text-xs">
                                {(c.items || []).map((item) => (
                                    <span
                                        key={item.id}
                                        className="rounded-lg bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-emerald-900"
                                    >
                                        <strong>{item.quantity_per_student}×</strong> {item.name}{' '}
                                        (Stock: {item.stock_quantity})
                                    </span>
                                ))}
                            </div>

                            <div>
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="font-semibold text-slate-700">
                                        Distribution Progress: {prog.claimed ?? 0} Claimed ·{' '}
                                        {prog.partial ?? 0} Partial · {prog.unclaimed ?? 0}{' '}
                                        Unclaimed (of {prog.total_eligible ?? 0} eligible)
                                    </span>
                                    <span className="font-mono font-bold text-emerald-700">
                                        {prog.completion_rate ?? 0}%
                                    </span>
                                </div>
                                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                        className="h-full bg-emerald-600 transition-all"
                                        style={{
                                            width: `${Math.min(100, Number(prog.completion_rate || 0))}%`,
                                        }}
                                    />
                                </div>
                            </div>

                            {(prog.by_grade_section || []).length > 0 && (
                                <div className="ss-table-wrap">
                                    <table className="ss-table min-w-[540px]">
                                        <thead>
                                            <tr>
                                                <th className="ss-th-num">#</th>
                                                <th>Grade / Section</th>
                                                <th className="text-right">Eligible</th>
                                                <th className="text-right text-emerald-700">
                                                    Claimed
                                                </th>
                                                <th className="text-right text-amber-700">
                                                    Partial
                                                </th>
                                                <th className="text-right">Unclaimed</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {prog.by_grade_section.map((row, idx) => (
                                                <tr key={idx}>
                                                    <td className="ss-td-num">{idx + 1}</td>
                                                    <td className="font-medium text-slate-800">
                                                        {row.grade_level} — {row.section}
                                                    </td>
                                                    <td className="py-1.5 px-2 text-right font-mono">
                                                        {row.eligible}
                                                    </td>
                                                    <td className="py-1.5 px-2 text-right font-mono font-bold text-emerald-700">
                                                        {row.claimed}
                                                    </td>
                                                    <td className="py-1.5 px-2 text-right font-mono text-amber-700">
                                                        {row.partial}
                                                    </td>
                                                    <td className="py-1.5 pl-2 text-right font-mono text-slate-500">
                                                        {row.unclaimed}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    );
                })}
                {campaignRows.length === 0 && (
                    <div className="ss-card p-6">
                        <EmptyState
                            icon={Gift}
                            tone="emerald"
                            title="No free supply campaigns yet"
                            description="Tag items as Free Student Kit in the Master Catalog, then build your first student kit campaign above."
                            action={{
                                label: 'Open Master Catalog',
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
                    itemLabel="campaigns"
                />
            </div>
        </AppLayout>
    );
}
