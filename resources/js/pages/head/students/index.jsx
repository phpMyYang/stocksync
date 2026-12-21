import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Archive,
    Calendar,
    GraduationCap,
    Hash,
    Pencil,
    Plus,
    Save,
    Search,
    User,
    Users,
    X,
} from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import StudentCsvImportCard from '../../../components/free-supplies/StudentCsvImportCard';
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
    const [editingId, setEditingId] = useState(null);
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

    const form = useForm({
        school_year_id: schoolYearId,
        student_number: '',
        first_name: '',
        middle_name: '',
        last_name: '',
        grade_level: '',
        section: '',
        is_active: true,
    });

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

    const startEdit = (s) => {
        setEditingId(s.id);
        form.setData({
            school_year_id: s.school_year_id,
            student_number: s.student_number,
            first_name: s.first_name,
            middle_name: s.middle_name || '',
            last_name: s.last_name,
            grade_level: s.grade_level,
            section: s.section,
            is_active: !!s.is_active,
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        form.reset();
        form.setData('school_year_id', schoolYearId);
    };

    const submit = async (e) => {
        e.preventDefault();
        const fullName = `${form.data.last_name}, ${form.data.first_name}`;
        const ok = await confirm({
            title: editingId ? 'Update Student Record?' : 'Add Student to Masterlist?',
            message: editingId
                ? 'Save these updates to the student masterlist entry?'
                : 'Enroll this student in the selected School Year roster?',
            confirmLabel: editingId ? 'Update Student' : 'Add Student',
            tone: 'emerald',
            details: [
                { label: 'Student ID / LRN', value: form.data.student_number },
                { label: 'Student Name', value: fullName },
                {
                    label: 'Grade & Section',
                    value: `${form.data.grade_level} — ${form.data.section}`,
                },
            ],
        });
        if (!ok) return;
        form.transform((d) => ({ ...d, school_year_id: schoolYearId || d.school_year_id }));
        if (editingId) {
            form.put(`/head/students/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            form.post('/head/students', {
                preserveScroll: true,
                onSuccess: () => {
                    form.reset(
                        'student_number',
                        'first_name',
                        'middle_name',
                        'last_name',
                        'grade_level',
                        'section'
                    );
                },
            });
        }
    };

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

    return (
        <AppLayout title="Student Masterlist & CSV Import">
            <div className="space-y-6">
                <StudentCsvImportCard schoolYearId={schoolYearId} recentImports={recentImports} />

                <form
                    onSubmit={submit}
                    className="rounded-xl bg-white border border-emerald-100 p-5 space-y-4"
                >
                    <div className="flex items-center justify-between">
                        <h2 className="text-base font-bold text-slate-900">
                            {editingId ? 'Edit Student Record' : 'Add Single Student'}
                        </h2>
                        {editingId && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                            >
                                <X className="h-3.5 w-3.5" />
                                Cancel Edit
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        <div>
                            <FieldLabel
                                icon={Hash}
                                required
                                value={form.data.student_number}
                                maxLength={50}
                            >
                                Student ID / LRN
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={50}
                                value={form.data.student_number}
                                onChange={(e) => form.setData('student_number', e.target.value)}
                                placeholder="2026-0001"
                                className="ss-input font-mono uppercase"
                            />
                            {form.errors.student_number && (
                                <p className="text-xs text-rose-600 mt-1">
                                    {form.errors.student_number}
                                </p>
                            )}
                        </div>
                        <div>
                            <FieldLabel
                                icon={GraduationCap}
                                required
                                value={form.data.grade_level}
                                maxLength={50}
                            >
                                Grade Level
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={50}
                                value={form.data.grade_level}
                                onChange={(e) => form.setData('grade_level', e.target.value)}
                                placeholder="Grade 11"
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel
                                icon={Users}
                                required
                                value={form.data.section}
                                maxLength={80}
                            >
                                Section
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={80}
                                value={form.data.section}
                                onChange={(e) => form.setData('section', e.target.value)}
                                placeholder="STEM-A"
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel
                                icon={User}
                                required
                                value={form.data.first_name}
                                maxLength={100}
                            >
                                First Name
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={100}
                                placeholder="e.g., Juan"
                                value={form.data.first_name}
                                onChange={(e) => form.setData('first_name', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel icon={User} value={form.data.middle_name} maxLength={100}>
                                Middle Name
                            </FieldLabel>
                            <input
                                type="text"
                                maxLength={100}
                                placeholder="e.g., Santos"
                                value={form.data.middle_name}
                                onChange={(e) => form.setData('middle_name', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                        <div>
                            <FieldLabel
                                icon={User}
                                required
                                value={form.data.last_name}
                                maxLength={100}
                            >
                                Last Name
                            </FieldLabel>
                            <input
                                type="text"
                                required
                                maxLength={100}
                                placeholder="e.g., Dela Cruz"
                                value={form.data.last_name}
                                onChange={(e) => form.setData('last_name', e.target.value)}
                                className="ss-input"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.data.is_active}
                                onChange={(e) => form.setData('is_active', e.target.checked)}
                                className="rounded border-slate-300 text-emerald-600"
                            />
                            Enrolled / Active
                        </label>
                        <button
                            type="submit"
                            disabled={form.processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {editingId ? (
                                <Save className="h-3.5 w-3.5" />
                            ) : (
                                <Plus className="h-3.5 w-3.5" />
                            )}
                            {form.processing
                                ? 'Saving...'
                                : editingId
                                  ? 'Update Student'
                                  : 'Add Student'}
                        </button>
                    </div>
                </form>

                <div className="rounded-xl bg-white border border-emerald-100 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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

                <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                    <div className="p-5 overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[660px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Student ID / LRN</th>
                                    <th className="py-2 px-3">Full Name</th>
                                    <th className="py-2 px-3">Grade &amp; Section</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 pl-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((s) => (
                                    <tr key={s.id} className="border-t border-slate-100">
                                        <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">
                                            {s.student_number}
                                        </td>
                                        <td className="py-2.5 px-3 font-medium text-slate-900">
                                            {s.last_name}, {s.first_name} {s.middle_name || ''}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-600">
                                            {s.grade_level} — {s.section}
                                        </td>
                                        <td className="py-2.5 px-3">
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
                                        <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'edit',
                                                        label: 'Edit Student',
                                                        icon: Pencil,
                                                        tone: 'default',
                                                        onClick: () => startEdit(s),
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
                                ))}
                                {rows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No students registered in this School Year yet. Add one
                                            or upload a CSV above.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <ServerPagination paginator={students} itemLabel="students" />
                </div>
            </div>
        </AppLayout>
    );
}
