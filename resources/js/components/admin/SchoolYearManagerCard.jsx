import { router, useForm } from '@inertiajs/react';
import EmptyState from '../ui/EmptyState';
import {
    Archive,
    Calendar,
    CalendarCheck,
    CalendarDays,
    CalendarPlus,
    CheckCircle2,
    Plus,
} from 'lucide-react';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import PremiumDatePicker from '../ui/PremiumDatePicker';
import ActionButtons from '../ui/ActionButtons';
import { useConfirm } from '../ui/ConfirmationModal';

export default function SchoolYearManagerCard({ schoolYears = [] }) {
    const confirm = useConfirm();
    const syPagination = useClientPagination(schoolYears, 5, String(schoolYears.length));

    const syForm = useForm({
        name: '',
        starts_at: '',
        ends_at: '',
        set_active: false,
    });

    const createSchoolYear = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Create New School Year?',
            message: syForm.data.set_active
                ? 'This School Year will be created and immediately set as the active operational term.'
                : 'Add this School Year to the system calendar?',
            confirmLabel: 'Create School Year',
            tone: syForm.data.set_active ? 'amber' : 'emerald',
            details: [
                { label: 'School Year', value: syForm.data.name },
                { label: 'Period', value: `${syForm.data.starts_at} → ${syForm.data.ends_at}` },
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
            title: 'Activate School Year?',
            message:
                'All new POS shifts, student rosters, and free supply campaigns will use this School Year.',
            confirmLabel: 'Activate Term',
            tone: 'amber',
            details: [{ label: 'School Year', value: sy.name }],
        });
        if (!ok) return;
        router.patch(`/admin/school-years/${sy.id}/activate`, {}, { preserveScroll: true });
    };

    const archiveSchoolYear = async (sy) => {
        const ok = await confirm({
            title: 'Archive School Year?',
            message: 'Archived School Years become read-only historical records.',
            confirmLabel: 'Archive Term',
            tone: 'rose',
            details: [{ label: 'School Year', value: sy.name }],
        });
        if (!ok) return;
        router.patch(`/admin/school-years/${sy.id}/archive`, {}, { preserveScroll: true });
    };

    return (
        <div className="ss-card p-5 space-y-5 h-fit">
            <div>
                <CardHeader
                    icon={CalendarPlus}
                    title="Add School Year"
                    tone="emerald"
                    bordered={false}
                />
                <form onSubmit={createSchoolYear} className="space-y-4">
                    <div>
                        <FieldLabel
                            icon={Calendar}
                            required
                            value={syForm.data.name}
                            maxLength={50}
                        >
                            School Year Label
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                            <FieldLabel icon={CalendarDays} required>
                                Starts At
                            </FieldLabel>
                            <PremiumDatePicker
                                required
                                value={syForm.data.starts_at}
                                onChange={(val) => syForm.setData('starts_at', val)}
                                max={syForm.data.ends_at || ''}
                                placeholder="Select start date..."
                            />
                        </div>
                        <div>
                            <FieldLabel icon={CalendarCheck} required>
                                Ends At
                            </FieldLabel>
                            <PremiumDatePicker
                                required
                                value={syForm.data.ends_at}
                                onChange={(val) => syForm.setData('ends_at', val)}
                                min={syForm.data.starts_at || ''}
                                placeholder="Select end date..."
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
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            {syForm.processing ? 'Creating...' : 'Create School Year'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="pt-4 border-t border-slate-100">
                <CardHeader
                    icon={CalendarDays}
                    title="School Year Rollover & Archive"
                    tone="blue"
                    compact
                    bordered={false}
                />
                <div className="space-y-2">
                    {syPagination.paginatedItems.map((sy) => (
                        <div
                            key={sy.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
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
                                    <ActionButtons
                                        actions={[
                                            {
                                                key: 'activate',
                                                label: 'Activate School Year',
                                                icon: CheckCircle2,
                                                tone: 'solidEmerald',
                                                onClick: () => activateSchoolYear(sy),
                                            },
                                            {
                                                key: 'archive',
                                                label: 'Archive School Year',
                                                icon: Archive,
                                                tone: 'default',
                                                onClick: () => archiveSchoolYear(sy),
                                            },
                                        ]}
                                    />
                                )}
                            </div>
                        </div>
                    ))}
                    {schoolYears.length === 0 && (
                        <EmptyState
                            icon={CalendarDays}
                            tone="blue"
                            compact
                            title="No school years configured yet"
                            description="Create a school year above to activate student masterlists and supply campaigns."
                        />
                    )}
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
    );
}
