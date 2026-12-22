import { useEffect, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import { Gift, Printer, ScanBarcode, Search, X } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import FieldLabel from '../../../components/ui/FieldLabel';
import { CardHeader } from '../../../components/ui/Card';
import ActionButtons from '../../../components/ui/ActionButtons';
import CampaignReleaseCard from '../../../components/free-supplies/CampaignReleaseCard';
import ClaimSlipModal from '../../../components/free-supplies/ClaimSlipModal';
import { ClientPagination, ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';
import useClientPagination from '../../../hooks/use-client-pagination';

function formatStudentName(student) {
    if (!student) return '-';
    if (student.full_name) return student.full_name;
    return [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' ');
}

export default function StaffFreeSuppliesIndex({
    search: initialSearch = '',
    matchedStudents = [],
    selectedStudent = null,
    eligibleCampaigns = [],
    myClaims = null,
    lastSlip = null,
    branding = {},
}) {
    const [search, setSearch] = useState(initialSearch);
    const [slipTarget, setSlipTarget] = useState(lastSlip);
    const claimRows = Array.isArray(myClaims) ? myClaims : myClaims?.data || [];
    const claimOffset = getRowOffset(myClaims);

    const campaignPagination = useClientPagination(
        eligibleCampaigns,
        4,
        `${selectedStudent?.id || ''}|${eligibleCampaigns.length}`
    );

    useEffect(() => {
        if (lastSlip) {
            setSlipTarget(lastSlip);
        }
    }, [lastSlip]);

    const runLookup = (e) => {
        e.preventDefault();
        router.get('/staff/free-supplies', search.trim() ? { search: search.trim() } : {}, {
            preserveState: true,
            replace: true,
        });
    };

    const selectStudent = (studentId) => {
        router.get(
            '/staff/free-supplies',
            { search: search.trim() || undefined, student_id: studentId },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AppLayout title="Free Student Supplies Releasing">
            <div className={slipTarget ? 'print:hidden' : ''}>
                <form onSubmit={runLookup} className="ss-card p-5 mb-6 space-y-3">
                    <FieldLabel icon={ScanBarcode} size="md">
                        Scan Student ID / LRN Barcode or Search Student Name
                    </FieldLabel>
                    <div className="flex flex-wrap gap-2">
                        <input
                            type="text"
                            autoFocus
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Scan LRN / Student ID or type name + Enter..."
                            className="ss-input flex-1 min-w-[240px] border-emerald-300 bg-emerald-50/40 font-mono"
                        />
                        <button
                            type="submit"
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                        >
                            <Search className="h-3.5 w-3.5" />
                            Find Student
                        </button>
                    </div>

                    {matchedStudents.length > 1 && (
                        <div className="pt-2 flex flex-wrap gap-2">
                            {matchedStudents.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => selectStudent(s.id)}
                                    className={`rounded-lg border px-3 py-1.5 text-xs text-left cursor-pointer ${
                                        selectedStudent?.id === s.id
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                                    }`}
                                >
                                    <span className="font-mono font-bold">{s.student_number}</span>{' '}
                                    — {s.full_name} ({s.grade_level} {s.section})
                                </button>
                            ))}
                        </div>
                    )}
                </form>

                {selectedStudent && (
                    <div className="mb-6 space-y-4">
                        <div className="rounded-xl bg-emerald-600 text-white p-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <p className="text-xs uppercase font-semibold text-emerald-100">
                                    Selected Student
                                </p>
                                <p className="text-lg font-extrabold">
                                    {selectedStudent.full_name}
                                </p>
                                <p className="text-xs text-emerald-50 font-mono">
                                    ID: {selectedStudent.student_number} ·{' '}
                                    {selectedStudent.grade_level} — {selectedStudent.section}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/staff/free-supplies', {}, { replace: true });
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-3 py-1.5 cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                                Clear Selection
                            </button>
                        </div>

                        {eligibleCampaigns.length > 0 ? (
                            <>
                                {campaignPagination.paginatedItems.map((camp) => (
                                    <CampaignReleaseCard
                                        key={camp.id}
                                        campaign={camp}
                                        student={selectedStudent}
                                    />
                                ))}
                                {eligibleCampaigns.length > 4 && (
                                    <div className="ss-card overflow-hidden">
                                        <ClientPagination
                                            pagination={campaignPagination}
                                            perPageOptions={[4, 8, 12]}
                                            itemLabel="campaigns"
                                            compact
                                        />
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="ss-card p-6">
                                <EmptyState
                                    icon={Gift}
                                    tone="amber"
                                    title="No eligible campaigns for this student"
                                    description={`No active free supply kit campaigns currently apply to ${selectedStudent.grade_level} — ${selectedStudent.section}.`}
                                    action={{
                                        label: 'Clear Selection',
                                        icon: X,
                                        variant: 'outline',
                                        onClick: () => {
                                            setSearch('');
                                            router.get(
                                                '/staff/free-supplies',
                                                {},
                                                { replace: true }
                                            );
                                        },
                                    }}
                                />
                            </div>
                        )}
                    </div>
                )}

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={Gift}
                        title="My Recent Free Kit Releases"
                        subtitle="Student kit claims released and printable claim slips"
                        tone="violet"
                    />
                    <div className="ss-card-body">
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[700px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Claim Ref #</th>
                                        <th>Student</th>
                                        <th>Campaign</th>
                                        <th>Status</th>
                                        <th className="ss-sticky-action-th">Claim Slip</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {claimRows.map((clm, idx) => (
                                        <tr key={clm.id}>
                                            <td className="ss-td-num">{claimOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                                {clm.reference_number}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                <div className="font-semibold text-slate-900">
                                                    {formatStudentName(clm.student)}
                                                </div>
                                                <div className="font-mono text-[11px] text-slate-400">
                                                    {clm.student?.student_number} ·{' '}
                                                    {clm.student?.grade_level}{' '}
                                                    {clm.student?.section}
                                                </div>
                                            </td>
                                            <td className="py-2.5 px-3">{clm.campaign?.name}</td>
                                            <td className="py-2.5 px-3">
                                                <span
                                                    className={`uppercase px-2 py-0.5 rounded-full font-semibold ${
                                                        clm.status === 'claimed'
                                                            ? 'bg-emerald-100 text-emerald-800'
                                                            : 'bg-amber-100 text-amber-800'
                                                    }`}
                                                >
                                                    {clm.status}
                                                </span>
                                            </td>
                                            <td className="py-2.5 ss-sticky-action-td">
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'print',
                                                            label: 'Print Claim Slip',
                                                            icon: Printer,
                                                            tone: 'default',
                                                            onClick: () => setSlipTarget(clm),
                                                        },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                    {claimRows.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="ss-td-empty">
                                                <EmptyState
                                                    icon={Gift}
                                                    tone="violet"
                                                    title="No student kits released yet"
                                                    description="Scan a Student ID or search by name above to release eligible free supply kits."
                                                />
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <ServerPagination
                        paginator={myClaims}
                        pageName="claims_page"
                        perPageParam="claims_per_page"
                        itemLabel="claims"
                    />
                </div>
            </div>

            <ClaimSlipModal
                slip={slipTarget}
                branding={branding}
                onClose={() => setSlipTarget(null)}
            />
        </AppLayout>
    );
}
