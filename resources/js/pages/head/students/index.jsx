import { useEffect, useMemo, useRef, useState } from 'react';
import EmptyState from '../../../components/ui/EmptyState';
import { router } from '@inertiajs/react';
import { Archive, Calendar, GraduationCap, Pencil, RotateCcw, Search } from 'lucide-react';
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
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function StudentsIndex({
    students,
    schoolYears = [],
    activeSchoolYear = null,
    gradeLevels = [],
    filters = {},
    recentImports = [],
}) {
    const [schoolYearId, setSchoolYearId] = useState(
        filters.school_year_id || activeSchoolYear?.id || ''
    );
    const [search, setSearch] = useState(filters.search || '');
    const [gradeLevel, setGradeLevel] = useState(filters.grade_level || '');
    const [editingStudent, setEditingStudent] = useState(null);
    const firstRender = useRef(true);
    const confirm = useConfirm();

    const schoolYearOptions = useMemo(
        () =>
            schoolYears.map((sy) => ({
                value: sy.id,
                label: sy.name,
                badge: sy.is_active ? 'Active' : '',
            })),
        [schoolYears]
    );

    const gradeFilterOptions = useMemo(
        () => [
            { value: '', label: 'All Grade Levels' },
            ...gradeLevels.map((g) => ({ value: g, label: g })),
        ],
        [gradeLevels]
    );

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const t = setTimeout(() => {
            router.get(
                '/head/students',
                {
                    school_year_id: schoolYearId || undefined,
                    search: search || undefined,
                    grade_level: gradeLevel || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 300);
        return () => clearTimeout(t);
    }, [schoolYearId, search, gradeLevel]);

    const archiveStudent = async (s) => {
        const ok = await confirm({
            title: 'Archive Student to Recycle Bin?',
            message:
                'This student record will be archived and can be restored from the Recycle Bin.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [
                { label: 'Student ID / LRN', value: s.student_number },
                { label: 'Name', value: `${s.last_name}, ${s.first_name}` },
            ],
        });
        if (!ok) return;
        router.delete(`/head/students/${s.id}`, { preserveScroll: true });
    };

    const rows = students?.data || [];
    const selection = useTableSelection(rows.map((s) => s.id));

    const bulkArchiveStudents = async () => {
        if (selection.selectedCount === 0) return;
        const ok = await confirm({
            title: 'Archive Selected Students?',
            message: 'Selected student records will be moved to the Recycle Bin.',
            confirmLabel: `Archive ${selection.selectedCount} Student(s)`,
            tone: 'rose',
            details: [
                { label: 'Selected Records', value: `${selection.selectedCount} student(s)` },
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
                        <FieldLabel icon={Calendar}>School Year</FieldLabel>
                        <PremiumSelect
                            searchable
                            value={schoolYearId}
                            onChange={setSchoolYearId}
                            options={schoolYearOptions}
                            placeholder="Select school year..."
                            searchPlaceholder="Search school year..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={GraduationCap}>Grade Level Filter</FieldLabel>
                        <PremiumSelect
                            searchable
                            clearable
                            value={gradeLevel}
                            onChange={setGradeLevel}
                            options={gradeFilterOptions}
                            placeholder="All Grade Levels"
                            searchPlaceholder="Search grade level..."
                        />
                    </div>
                    <div>
                        <FieldLabel icon={Search}>Search Students</FieldLabel>
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search Student ID or name..."
                            className="ss-input"
                        />
                    </div>
                </div>

                <div className="ss-card overflow-hidden">
                    <div className="p-5">
                        <TableSelectionBar
                            count={selection.selectedCount}
                            itemLabel="student(s)"
                            onClear={selection.clear}
                        >
                            <button
                                type="button"
                                onClick={bulkArchiveStudents}
                                className="ss-btn-sm border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                            >
                                <Archive className="h-3.5 w-3.5" />
                                Archive Selected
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
                                                ariaLabel="Select all students on this page"
                                            />
                                        </th>
                                        <th>Student ID / LRN</th>
                                        <th>Full Name</th>
                                        <th>Grade &amp; Section</th>
                                        <th>Status</th>
                                        <th className="ss-sticky-action-th">Actions</th>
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
                                                        ariaLabel={`Select ${s.student_number}`}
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
                                                        {s.is_active ? 'Active' : 'Inactive'}
                                                    </span>
                                                </td>
                                                <td className="ss-sticky-action-td">
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'edit',
                                                                label: 'Edit Student',
                                                                icon: Pencil,
                                                                tone: 'default',
                                                                onClick: () => setEditingStudent(s),
                                                            },
                                                            {
                                                                key: 'archive',
                                                                label: 'Archive to Recycle Bin',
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
                                                        search || gradeLevel
                                                            ? 'No matching students found'
                                                            : 'No students enrolled in this School Year'
                                                    }
                                                    description={
                                                        search || gradeLevel
                                                            ? 'Try clearing your search keyword or grade level filter to view the full student roster.'
                                                            : 'Add a single student or upload a CSV masterlist above to enroll learners for this term.'
                                                    }
                                                    action={
                                                        search || gradeLevel
                                                            ? {
                                                                  label: 'Reset Filters',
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
                    <ServerPagination paginator={students} itemLabel="students" />
                </div>
            </div>
        </AppLayout>
    );
}
