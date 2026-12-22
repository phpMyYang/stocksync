import { useForm } from '@inertiajs/react';
import { GraduationCap, Hash, Pencil, Plus, Save, User, UserPlus, Users, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';

export default function StudentFormCard({ student = null, schoolYearId = '', onDone, onCancel }) {
    const confirm = useConfirm();
    const isEdit = Boolean(student);

    const form = useForm({
        school_year_id: student?.school_year_id || schoolYearId || '',
        student_number: student?.student_number || '',
        first_name: student?.first_name || '',
        middle_name: student?.middle_name || '',
        last_name: student?.last_name || '',
        grade_level: student?.grade_level || '',
        section: student?.section || '',
        is_active: student ? !!student.is_active : true,
    });

    const submit = async (e) => {
        e.preventDefault();
        const fullName = `${form.data.last_name}, ${form.data.first_name}`;
        const ok = await confirm({
            title: isEdit ? 'Update Student Record?' : 'Add Student to Masterlist?',
            message: isEdit
                ? 'Save these updates to the student masterlist entry?'
                : 'Enroll this student in the selected School Year roster?',
            confirmLabel: isEdit ? 'Update Student' : 'Add Student',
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
        if (isEdit) {
            form.put(`/head/students/${student.id}`, {
                preserveScroll: true,
                onSuccess: () => onDone?.(),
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
                    onDone?.();
                },
            });
        }
    };

    return (
        <form onSubmit={submit} className="ss-card p-5 space-y-4">
            <CardHeader
                icon={isEdit ? Pencil : UserPlus}
                title={isEdit ? 'Edit Student Record' : 'Add Single Student'}
                tone={isEdit ? 'amber' : 'emerald'}
                bordered={false}
                action={
                    isEdit && (
                        <button
                            type="button"
                            onClick={onCancel || onDone}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                            Cancel Edit
                        </button>
                    )
                }
            />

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
                        <p className="text-xs text-rose-600 mt-1">{form.errors.student_number}</p>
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
                    <FieldLabel icon={Users} required value={form.data.section} maxLength={80}>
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
                    <FieldLabel icon={User} required value={form.data.first_name} maxLength={100}>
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
                    <FieldLabel icon={User} required value={form.data.last_name} maxLength={100}>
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
                    {isEdit ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {form.processing ? 'Saving...' : isEdit ? 'Update Student' : 'Add Student'}
                </button>
            </div>
        </form>
    );
}
