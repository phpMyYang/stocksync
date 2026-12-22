import { useForm } from '@inertiajs/react';
import { GraduationCap, Hash, Plus, Save, User, Users, X } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StudentFormCard({ student = null, schoolYearId = '', onDone, onCancel }) {
    const { t } = usePreferences();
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
            title: isEdit ? t('head.stu.confirm_edit_title') : t('head.stu.confirm_add_title'),
            message: isEdit ? t('head.stu.confirm_edit_msg') : t('head.stu.confirm_add_msg'),
            confirmLabel: isEdit ? t('head.stu.update_btn') : t('head.stu.add_btn'),
            tone: 'emerald',
            details: [
                { label: t('staff.free.slip_lrn'), value: form.data.student_number },
                { label: t('staff.free.slip_student_name'), value: fullName },
                {
                    label: t('staff.free.slip_grade_section'),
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
        <form onSubmit={submit} className="ss-card overflow-hidden">
            <CardHeader
                icon={GraduationCap}
                title={isEdit ? t('head.stu.form_edit_title') : t('head.stu.form_add_title')}
                subtitle={t('head.stu.form_sub')}
                tone={isEdit ? 'amber' : 'emerald'}
                action={
                    isEdit && (
                        <button
                            type="button"
                            onClick={onCancel || onDone}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                            {t('head.stu.cancel_edit')}
                        </button>
                    )
                }
            />

            <div className="ss-card-body space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    <div>
                        <FieldLabel
                            icon={Hash}
                            required
                            value={form.data.student_number}
                            maxLength={50}
                        >
                            {t('staff.free.slip_lrn')}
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
                            {t('head.stu.grade_label')}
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
                            {t('head.stu.section_label')}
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
                            {t('head.stu.first_name')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={100}
                            placeholder="Juan"
                            value={form.data.first_name}
                            onChange={(e) => form.setData('first_name', e.target.value)}
                            className="ss-input"
                        />
                    </div>
                    <div>
                        <FieldLabel icon={User} value={form.data.middle_name} maxLength={100}>
                            {t('head.stu.middle_name')}
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={100}
                            placeholder="Santos"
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
                            {t('head.stu.last_name')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={100}
                            placeholder="Dela Cruz"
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
                        {t('head.stu.enrolled_active')}
                    </label>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                        {isEdit ? (
                            <Save className="h-3.5 w-3.5" />
                        ) : (
                            <Plus className="h-3.5 w-3.5" />
                        )}
                        {form.processing
                            ? t('staff.stock.saving')
                            : isEdit
                              ? t('head.stu.update_btn')
                              : t('head.stu.add_btn')}
                    </button>
                </div>
            </div>
        </form>
    );
}
