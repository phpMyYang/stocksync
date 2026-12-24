import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Archive,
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

export default function StudentsIndex({
    students,
    schoolYears = [],
    activeSchoolYear = null,
    gradeLevels = [],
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
    const [section, setSection] = useState(filters.section || '');
    const [editingStudent, setEditingStudent] = useState(null);
    const firstRender = useRef(true);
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

    const sectionFilterOptions = useMemo(
        () => [
            { value: '', label: 'All Sections' },
            ...sections.map((sec) => ({ value: sec, label: sec })),
        ],
        [sections]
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
                    section: section || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [schoolYearId, search, gradeLevel, section]);

    const archiveStudent = async (s) => {
        const ok = await confirm({
            title: t('head.stu.archive_confirm_title'),
            message: t('head.stu.archive_confirm_msg'),
            confirmLabel: t('head.prod.archive_confirm_btn'),
            tone: 'rose',
            details: [
                { label: t('staff.free.slip_lrn'), value: s.student_number },
                { label: t('head.cat.col_name'), value: `${s.last_name}, ${s.first_name}` },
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

    const hasFilters = Boolean(search || gradeLevel);

    return (
        <AppLayout title="Student Masterlist & CSV Import">
            <div className="space-y-6">
                <StudentCsvImportCard schoolYearId={schoolYearId} recentImports={recentImports} />

                <StudentFormCard
                    key={editingStudent?.id || 'create'}
                    student={editingStudent}
                    schoolYearId={schoolYearId}
                    onDone={() => setEditingStudent(null)}
                    onCancel={() => setEditingStudent(null)}
                />

                <div className="ss-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
                        <FieldLabel icon={Layers}>Section</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={section}
                            onChange={setSection}
                            options={sectionFilterOptions}
                            placeholder="All Sections"
                            searchPlaceholder="Search section..."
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
                            <table className="ss-table min-w-[700px]">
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
                                        <th>{t('staff.free.slip_lrn')}</th>
                                        <th>{t('head.stu.col_fullname')}</th>
                                        <th>{t('staff.free.slip_grade_section')}</th>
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
                                                <td className="font-mono font-bold text-slate-900">
                                                    {s.student_number}
                                                </td>
                                                <td className="font-medium text-slate-900">
                                                    {s.last_name}, {s.first_name}{' '}
                                                    {s.middle_name || ''}
                                                </td>
                                                <td className="text-slate-600">
                                                    {s.grade_level} — {s.section}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`px-2 py-0.5 rounded-full font-semibold ${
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
                                                                onClick: () => setEditingStudent(s),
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
                                            <td colSpan={6} className="ss-td-empty">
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
