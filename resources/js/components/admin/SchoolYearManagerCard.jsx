import { router, useForm } from '@inertiajs/react';
import { Calendar, CalendarCheck, CalendarDays } from 'lucide-react';
import { ClientPagination } from '../ui/Pagination';
import useClientPagination from '../../hooks/use-client-pagination';
import FieldLabel from '../ui/FieldLabel';

export default function SchoolYearManagerCard({ schoolYears = [] }) {
    const syPagination = useClientPagination(schoolYears, 5, String(schoolYears.length));

    const syForm = useForm({
        name: '',
        starts_at: '',
        ends_at: '',
        set_active: false,
    });

    const createSchoolYear = (e) => {
        e.preventDefault();
        syForm.post('/admin/school-years', {
            preserveScroll: true,
            onSuccess: () => syForm.reset(),
        });
    };

    return (
        <div className="rounded-xl bg-white border border-emerald-100 p-5 space-y-5 h-fit">
            <div>
                <h2 className="text-base font-bold text-slate-900 mb-3">Add School Year</h2>
                <form onSubmit={createSchoolYear} className="space-y-3">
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
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        {syForm.errors.name && (
                            <p className="text-xs text-rose-600 mt-1">{syForm.errors.name}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <FieldLabel icon={CalendarDays} required>
                                Starts At
                            </FieldLabel>
                            <input
                                type="date"
                                required
                                value={syForm.data.starts_at}
                                onChange={(e) => syForm.setData('starts_at', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                        <div>
                            <FieldLabel icon={CalendarCheck} required>
                                Ends At
                            </FieldLabel>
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
    );
}
