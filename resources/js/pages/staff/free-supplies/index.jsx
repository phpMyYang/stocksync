import { useCallback, useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { CalendarClock, Gift, RotateCcw, Search, UserX, X } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import FieldLabel from '../../../components/ui/FieldLabel';
import EmptyState from '../../../components/ui/EmptyState';
import CampaignReleaseCard from '../../../components/free-supplies/CampaignReleaseCard';
import ClaimSlipModal from '../../../components/free-supplies/ClaimSlipModal';
import StaffRecentClaimsCard from '../../../components/free-supplies/StaffRecentClaimsCard';
import { ClientPagination } from '../../../components/ui/Pagination';
import useClientPagination from '../../../hooks/use-client-pagination';
import { usePreferences } from '../../../contexts/PreferencesContext';

function formatStudentName(student) {
    if (!student) return '-';
    if (student.full_name) return student.full_name;
    return [student.first_name, student.middle_name, student.last_name, student.suffix]
        .filter(Boolean)
        .join(' ');
}

function formatGradeStrandSection(student) {
    if (!student) return '-';
    const gradeStrand = [student.grade_level, student.strand].filter(Boolean).join(' · ');
    return [gradeStrand, student.section].filter(Boolean).join(' — ') || '-';
}

export default function StaffFreeSuppliesIndex({
    search: initialSearch = '',
    matchedStudents = [],
    selectedStudent = null,
    eligibleCampaigns = [],
    scheduledCampaignNotices = [],
    myClaims = null,
    claimFilters = {},
    lastSlip = null,
    branding = {},
}) {
    const { t } = usePreferences();
    const [search, setSearch] = useState(initialSearch);
    const [claimSearch, setClaimSearch] = useState(claimFilters.claim_search || '');
    const [claimStatus, setClaimStatus] = useState(claimFilters.claim_status || '');
    const [slipTarget, setSlipTarget] = useState(lastSlip);

    const searchInputRef = useRef(null);
    const firstClaimsRender = useRef(true);
    const firstSearchRender = useRef(true);
    const searchTimerRef = useRef(null);
    const lastRequestedRef = useRef(initialSearch);

    const campaignPagination = useClientPagination(
        eligibleCampaigns,
        4,
        `${selectedStudent?.id || ''}|${eligibleCampaigns.length}`
    );

    useEffect(() => {
        lastRequestedRef.current = initialSearch;
        setSearch(initialSearch);
    }, [initialSearch]);

    useEffect(() => {
        if (lastSlip) {
            setSlipTarget(lastSlip);
        }
    }, [lastSlip]);

    const buildQueryParams = useCallback(
        (overrides = {}) => {
            const params = {
                search: initialSearch || undefined,
                student_id: selectedStudent?.id || undefined,
                claim_search: claimSearch.trim() || undefined,
                claim_status: claimStatus || undefined,
                ...overrides,
            };
            return Object.fromEntries(
                Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
            );
        },
        [initialSearch, selectedStudent?.id, claimSearch, claimStatus]
    );

    const executeStudentLookup = useCallback(
        (rawValue) => {
            if (searchTimerRef.current) {
                clearTimeout(searchTimerRef.current);
                searchTimerRef.current = null;
            }
            const trimmed = String(rawValue ?? '').trim();
            lastRequestedRef.current = trimmed;

            router.get(
                '/staff/free-supplies',
                buildQueryParams({ search: trimmed || undefined, student_id: undefined }),
                { preserveState: true, preserveScroll: true, replace: true }
            );
        },
        [buildQueryParams]
    );

    useEffect(() => {
        if (firstSearchRender.current) {
            firstSearchRender.current = false;
            return undefined;
        }
        const trimmed = search.trim();
        if (trimmed === lastRequestedRef.current) return undefined;

        searchTimerRef.current = setTimeout(() => {
            executeStudentLookup(trimmed);
        }, 320);

        return () => {
            if (searchTimerRef.current) {
                clearTimeout(searchTimerRef.current);
                searchTimerRef.current = null;
            }
        };
    }, [search, executeStudentLookup]);

    useEffect(() => {
        if (firstClaimsRender.current) {
            firstClaimsRender.current = false;
            return undefined;
        }
        const timer = setTimeout(() => {
            router.get('/staff/free-supplies', buildQueryParams(), {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [claimSearch, claimStatus]);

    const runLookup = (e) => {
        e.preventDefault();
        executeStudentLookup(searchInputRef.current?.value ?? search);
    };

    const selectStudent = (studentId) => {
        router.get(
            '/staff/free-supplies',
            buildQueryParams({ search: search.trim() || undefined, student_id: studentId }),
            { preserveState: true, replace: true }
        );
    };

    const clearStudentSelection = () => {
        lastRequestedRef.current = '';
        setSearch('');
        router.get(
            '/staff/free-supplies',
            buildQueryParams({ search: undefined, student_id: undefined }),
            {
                replace: true,
                onFinish: () => searchInputRef.current?.focus(),
            }
        );
    };

    const showNoStudentFound =
        Boolean(initialSearch) && !selectedStudent && matchedStudents.length === 0;

    return (
        <AppLayout title="Free Student Supplies Releasing">
            <div className={slipTarget ? 'print:hidden' : ''}>
                <form onSubmit={runLookup} className="ss-card p-5 mb-6 space-y-3">
                    <FieldLabel icon={Search} size="md">
                        {t('staff.free.scan_label')}
                    </FieldLabel>
                    <div className="flex flex-wrap gap-2">
                        <input
                            ref={searchInputRef}
                            type="text"
                            autoFocus
                            autoComplete="off"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('staff.free.scan_placeholder')}
                            className="ss-input flex-1 min-w-[240px]"
                        />
                        {search.trim() !== '' && (
                            <button
                                type="button"
                                onClick={clearStudentSelection}
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shrink-0"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                {t('staff.free.clear_selection')}
                            </button>
                        )}
                        <button
                            type="submit"
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
                        >
                            <Search className="h-3.5 w-3.5" />
                            {t('staff.free.find_btn')}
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
                                    <span className="font-mono font-bold">{s.student_number}</span>
                                    {s.lrn && (
                                        <span className="font-mono opacity-80"> · {s.lrn}</span>
                                    )}{' '}
                                    — {s.full_name} ({formatGradeStrandSection(s)})
                                </button>
                            ))}
                        </div>
                    )}

                    {showNoStudentFound && (
                        <div className="pt-2">
                            <EmptyState
                                icon={UserX}
                                tone="amber"
                                compact
                                title={t('staff.free.no_student_title')}
                                description={t('staff.free.no_student_desc', {
                                    query: initialSearch,
                                })}
                                action={{
                                    label: t('staff.free.clear_selection'),
                                    icon: RotateCcw,
                                    variant: 'outline',
                                    onClick: clearStudentSelection,
                                }}
                            />
                        </div>
                    )}
                </form>

                {selectedStudent && (
                    <div className="mb-6 space-y-4">
                        <div className="rounded-xl bg-emerald-600 text-white p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                            <div className="min-w-0">
                                <p className="text-xs uppercase font-semibold text-emerald-100">
                                    {t('staff.free.selected_student')}
                                </p>
                                <p className="text-lg font-extrabold truncate">
                                    {selectedStudent.full_name}
                                </p>
                                <p className="text-xs text-emerald-50 font-mono">
                                    {t('staff.free.student_id_prefix')}{' '}
                                    {selectedStudent.student_number}
                                    {selectedStudent.lrn && (
                                        <>
                                            {' '}
                                            · {t('staff.free.lrn_prefix')} {selectedStudent.lrn}
                                        </>
                                    )}{' '}
                                    · {formatGradeStrandSection(selectedStudent)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={clearStudentSelection}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold px-3 py-1.5 cursor-pointer shrink-0"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('staff.free.clear_selection')}
                            </button>
                        </div>

                        {scheduledCampaignNotices.length > 0 && (
                            <div className="space-y-2">
                                {scheduledCampaignNotices.map((notice) => {
                                    const isUpcoming = notice.schedule_status === 'upcoming';
                                    return (
                                        <div
                                            key={notice.id}
                                            className={`rounded-xl border px-4 py-2.5 text-xs flex items-center gap-2.5 ${
                                                isUpcoming
                                                    ? 'border-blue-200 bg-blue-50 text-blue-800'
                                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                            }`}
                                        >
                                            <CalendarClock className="h-4 w-4 shrink-0" />
                                            <span className="font-medium">
                                                {isUpcoming
                                                    ? t('staff.free.upcoming_notice', {
                                                          name: notice.name,
                                                          date: notice.starts_at || '-',
                                                      })
                                                    : t('staff.free.ended_notice', {
                                                          name: notice.name,
                                                          date: notice.ends_at || '-',
                                                      })}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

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
                                            itemLabel={t('staff.free.item_campaigns')}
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
                                    title={t('staff.free.no_campaigns_title')}
                                    description={t('staff.free.no_campaigns_desc', {
                                        grade: selectedStudent.grade_level,
                                        section: selectedStudent.section,
                                    })}
                                    action={{
                                        label: t('staff.free.clear_selection'),
                                        icon: X,
                                        variant: 'outline',
                                        onClick: clearStudentSelection,
                                    }}
                                />
                            </div>
                        )}
                    </div>
                )}

                <StaffRecentClaimsCard
                    myClaims={myClaims}
                    claimSearch={claimSearch}
                    onClaimSearchChange={setClaimSearch}
                    claimStatus={claimStatus}
                    onClaimStatusChange={setClaimStatus}
                    onClearFilters={() => {
                        setClaimSearch('');
                        setClaimStatus('');
                    }}
                    onPrintSlip={setSlipTarget}
                />
            </div>

            <ClaimSlipModal
                slip={slipTarget}
                branding={branding}
                onClose={() => setSlipTarget(null)}
            />
        </AppLayout>
    );
}
