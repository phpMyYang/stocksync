import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Archive,
    BookOpen,
    Calendar,
    Download,
    GraduationCap,
    Layers,
    Pencil,
    RotateCcw,
    Search,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import {
    TableCheckbox,
    TableSelectionBar,
    useTableSelection,
} from '../../../components/ui/TableUtils';
import StudentCsvImportCard from '../../../components/free-supplies/StudentCsvImportCard';
import StudentFormCard from '../../../components/free-supplies/StudentFormCard';
import FieldLabel from '../../../components/ui/FieldLabel';
import PremiumSelect from '../../../components/ui/PremiumSelect';
import ActionButtons from '../../../components/ui/ActionButtons';
import { CardHeader } from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import { usePreferences } from '../../../contexts/PreferencesContext';

function formatRosterName(s) {
    const firstParts = [s.first_name, s.middle_name, s.suffix].filter(Boolean).join(' ');
    return `${s.last_name}, ${firstParts}`.trim();
}

export default function StudentsIndex({
    students,
    schoolYears = [],
    activeSchoolYear = null,
    gradeLevels = [],
    strands = [],
    sections = [],
    filters = {},
    recentImports = [],
}) {
    const { t } = usePreferences();
    const [schoolYearId, setSchoolYearId] = useState(
        filters.school_year_id || activeSchoolYear?.id || ''
    );
    const [search, setSearch] = useState(filters.search || '');
    const [gradeLevel, setGradeLevel] = useState(filters.grade_level || '');
    const [strand, setStrand] = useState(filters.strand || '');
    const [section, setSection] = useState(filters.section || '');
    const [editingStudent, setEditingStudent] = useState(null);
    const firstRender = useRef(true);
    const formAnchorRef = useRef(null);
    const confirm = useConfirm();

    const schoolYearOptions = useMemo(
        () =>
            schoolYears.map((sy) => ({
                value: sy.id,
                label: sy.name,
                badge: sy.is_active ? t('head.reports.active_badge') : '',
            })),
        [schoolYears, t]
    );

    const gradeFilterOptions = useMemo(
        () => [
            { value: '', label: t('head.stu.all_grades') },
            ...gradeLevels.map((g) => ({ value: g, label: g })),
        ],
        [gradeLevels, t]
    );

    const strandFilterOptions = useMemo(
        () => [
            { value: '', label: t('head.stu.all_strands') },
            ...strands.map((st) => ({ value: st, label: st })),
        ],
        [strands, t]
    );

    const sectionFilterOptions = useMemo(
        () => [
            { value: '', label: t('head.stu.all_sections') },
            ...sections.map((sec) => ({ value: sec, label: sec })),
        ],
        [sections, t]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                '/head/students',
                {
                    school_year_id: schoolYearId || undefined,
                    search: search || undefined,
                    grade_level: gradeLevel || undefined,
                    strand: strand || undefined,
                    section: section || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [schoolYearId, search, gradeLevel, strand, section]);

    const startEdit = (s) => {
        setEditingStudent(s);
        formAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const archiveStudent = async (s) => {
        const ok = await confirm({
            title: t('head.stu.archive_confirm_title'),
            message: t('head.stu.archive_confirm_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [
                { label: t('head.stu.student_number'), value: s.student_number },
                ...(s.lrn ? [{ label: t('head.stu.col_lrn'), value: s.lrn }] : []),
                { label: t('head.cat.col_name'), value: formatRosterName(s) },
            ],
        });
        if (!ok) return;
        router.delete(`/head/students/${s.id}`, { preserveScroll: true });
    };

    const rows = students?.data || [];

    const handleExportCsv = async () => {
        const params = new URLSearchParams();
        if (schoolYearId) params.set('school_year_id', schoolYearId);
        if (search) params.set('search', search);
        if (gradeLevel) params.set('grade_level', gradeLevel);
        if (strand) params.set('strand', strand);
        if (section) params.set('section', section);
        const total = students?.total ?? rows.length;
        const ok = await confirm({
            title: 'Export Student Roster to CSV?',
            message: 'Download the currently filtered student roster as a CSV file?',
            confirmLabel: 'Download CSV',
            tone: 'emerald',
            details: [{ label: 'Matching Students', value: String(total) }],
        });
        if (!ok) return;
        const qs = params.toString();
        window.location.assign(
            qs ? `/head/students/export-csv?${qs}` : '/head/students/export-csv'
        );
    };

    const selection = useTableSelection(rows.map((s) => s.id));

    const bulkArchiveStudents = async () => {
        if (selection.selectedCount === 0) return;
        const ok = await confirm({
            title: t('head.stu.bulk_confirm_title'),
            message: t('head.stu.bulk_confirm_msg'),
            confirmLabel: t('head.stu.bulk_confirm_btn', { count: selection.selectedCount }),
            tone: 'rose',
            details: [
                {
                    label: t('head.stu.selected_records'),
                    value: `${selection.selectedCount} ${t('head.stu.item_selected', { count: selection.selectedCount })}`,
                },
            ],
        });
        if (!ok) return;
        router.post(
            '/head/students/bulk-archive',
            { ids: selection.selected },
            {
                preserveScroll: true,
                onSuccess: () => selection.clear(),
            }
        );
    };

    const hasFilters = Boolean(search || gradeLevel || strand || section);

    return (
        <AppLayout title="Student Masterlist & CSV Import">
            <div className="space-y-6">
                <StudentCsvImportCard schoolYearId={schoolYearId} recentImports={recentImports} />

                <div ref={formAnchorRef} className="scroll-mt-24">
                    <StudentFormCard
                        key={editingStudent?.id || 'create'}
                        student={editingStudent}
                        schoolYearId={schoolYearId}
                        onDone={() => setEditingStudent(null)}
                        onCancel={() => setEditingStudent(null)}
                    />
                </div>

                <div className="ss-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    <div>
                        <FieldLabel icon={Calendar}>{t('head.reports.sy_label')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            value={schoolYearId}
                            onChange={setSchoolYearId}
                            options={schoolYearOptions}
                            placeholder={t('head.stu.select_sy')}
                            searchPlaceholder={t('head.reports.sy_search')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={GraduationCap}>{t('head.stu.grade_filter')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={gradeLevel}
                            onChange={setGradeLevel}
                            options={gradeFilterOptions}
                            placeholder={t('head.stu.all_grades')}
                            searchPlaceholder={t('head.stu.grade_search')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={BookOpen}>{t('head.stu.strand_label')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={strand}
                            onChange={setStrand}
                            options={strandFilterOptions}
                            placeholder={t('head.stu.all_strands')}
                            searchPlaceholder={t('head.stu.strand_search')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Layers}>{t('head.stu.section_label')}</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={section}
                            onChange={setSection}
                            options={sectionFilterOptions}
                            placeholder={t('head.stu.all_sections')}
                            searchPlaceholder={t('head.stu.section_search')}
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Search}>{t('head.stu.search_label')}</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder={t('head.stu.search_placeholder')}
                            className="ss-input"
                        />
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <CardHeader
                        icon={GraduationCap}
                        title={t('head.stu.table_title')}
                        subtitle={t('head.stu.table_sub')}
                        tone="violet"
                        action={
                            <button
                                type="button"
                                onClick={handleExportCsv}
                                className="ss-btn-sm border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
                            >
                                <Download className="h-3.5 w-3.5" />
                                {t('head.reports.export_csv')}
                            </button>
                        }
                    />
                    <div className="ss-card-body">
                        <TableSelectionBar
                            count={selection.selectedCount}
                            itemLabel={t('head.stu.item_selected', {
                                count: selection.selectedCount,
                            })}
                            onClear={selection.clear}
                        >
                            <button
                                type="button"
                                onClick={bulkArchiveStudents}
                                className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                            >
                                <Archive className="h-3.5 w-3.5" />
                                {t('head.prod.archive_selected')}
                            </button>
                        </TableSelectionBar>

                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[900px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-check">
                                            <TableCheckbox
                                                checked={selection.allSelected}
                                                indeterminate={selection.someSelected}
                                                disabled={rows.length === 0}
                                                onChange={selection.toggleAll}
                                                ariaLabel={t('head.stu.select_all_aria')}
                                            />
                                        </th>
                                        <th>{t('head.stu.student_number')}</th>
                                        <th>{t('head.stu.col_lrn')}</th>
                                        <th>{t('head.stu.col_fullname')}</th>
                                        <th>{t('staff.free.slip_grade_section')}</th>
                                        <th>{t('head.stu.strand_label')}</th>
                                        <th>{t('staff.req.col_status')}</th>
                                        <th className="ss-sticky-action-th">
                                            {t('pos.sales.col_actions')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((s) => {
                                        const checked = selection.isSelected(s.id);
                                        return (
                                            <tr
                                                key={s.id}
                                                className={checked ? 'ss-row-selected' : ''}
                                            >
                                                <td className="ss-td-check">
                                                    <TableCheckbox
                                                        checked={checked}
                                                        onChange={() => selection.toggle(s.id)}
                                                        ariaLabel={t('head.prod.select_one_aria', {
                                                            name: s.student_number,
                                                        })}
                                                    />
                                                </td>
                                                <td className="font-mono font-bold text-slate-900 ss-td-wide whitespace-nowrap break-normal">
                                                    {s.student_number}
                                                </td>
                                                <td className="font-mono text-slate-600 ss-td-wide whitespace-nowrap break-normal">
                                                    {s.lrn || (
                                                        <span className="text-slate-400">-</span>
                                                    )}
                                                </td>
                                                <td className="font-medium text-slate-900">
                                                    {formatRosterName(s)}
                                                </td>
                                                <td className="text-slate-600 ss-td-wide whitespace-nowrap break-normal">
                                                    {s.grade_level} — {s.section}
                                                </td>
                                                <td className="ss-td-wide whitespace-nowrap break-normal">
                                                    {s.strand ? (
                                                        <span className="inline-block px-2 py-0.5 rounded bg-blue-50 border border-blue-200/80 text-[11px] font-semibold text-blue-800 whitespace-nowrap">
                                                            {s.strand}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">-</span>
                                                    )}
                                                </td>
                                                <td className="ss-td-wide whitespace-nowrap break-normal">
                                                    <span
                                                        className={`inline-block px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                                                            s.is_active
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-slate-200 text-slate-600'
                                                        }`}
                                                    >
                                                        {s.is_active
                                                            ? t('head.cat.active')
                                                            : t('head.cat.inactive')}
                                                    </span>
                                                </td>
                                                <td className="ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'edit',
                                                                label: t('head.stu.edit_action'),
                                                                icon: Pencil,
                                                                tone: 'default',
                                                                onClick: () => startEdit(s),
                                                            },
                                                            {
                                                                key: 'archive',
                                                                label: t('head.prod.archive_btn'),
                                                                icon: Archive,
                                                                tone: 'rose',
                                                                onClick: () => archiveStudent(s),
                                                            },
                                                        ]}
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {rows.length === 0 && (
                                        <tr>
                                            <td colSpan={8} className="ss-td-empty">
                                                <EmptyState
                                                    icon={GraduationCap}
                                                    tone="violet"
                                                    title={
                                                        hasFilters
                                                            ? t('head.stu.empty_match_title')
                                                            : t('head.stu.empty_title')
                                                    }
                                                    description={
                                                        hasFilters
                                                            ? t('head.stu.empty_match_desc')
                                                            : t('head.stu.empty_desc')
                                                    }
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
                                                                      setGradeLevel('');
                                                                      setStrand('');
                                                                      setSection('');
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
                    <ServerPagination paginator={students} itemLabel={t('head.stu.item_label')} />
                </div>
            </div>
        </AppLayout>
    );
}
