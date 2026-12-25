import { useForm } from '@inertiajs/react';
import {
    BookOpen,
    GraduationCap,
    Hash,
    IdCard,
    Plus,
    Save,
    Tag,
    User,
    Users,
    X,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

const SUFFIX_SUGGESTIONS = ['Jr.', 'Sr.', 'II', 'III', 'IV', 'V'];
const STRAND_SUGGESTIONS = [
    'STEM',
    'ABM',
    'HUMSS',
    'GAS',
    'TVL-ICT',
    'TVL-HE',
    'TVL-IA',
    'Arts & Design',
    'Sports',
];

export default function StudentFormCard({ student = null, schoolYearId = '', onDone, onCancel }) {
    const { t } = usePreferences();
    const confirm = useConfirm();
    const isEdit = Boolean(student);

    const form = useForm({
        school_year_id: student?.school_year_id || schoolYearId || '',
        student_number: student?.student_number || '',
        lrn: student?.lrn || '',
        first_name: student?.first_name || '',
        middle_name: student?.middle_name || '',
        last_name: student?.last_name || '',
        suffix: student?.suffix || '',
        grade_level: student?.grade_level || '',
        strand: student?.strand || '',
        section: student?.section || '',
        is_active: student ? !!student.is_active : true,
    });

    const submit = async (e) => {
        e.preventDefault();
        const namePart = [form.data.first_name, form.data.middle_name, form.data.suffix]
            .filter(Boolean)
            .join(' ');
        const fullName = `${form.data.last_name}, ${namePart}`.trim();
        const academicLine = [form.data.grade_level, form.data.strand, form.data.section]
            .filter(Boolean)
            .join(' — ');

        const ok = await confirm({
            title: isEdit ? t('head.stu.confirm_edit_title') : t('head.stu.confirm_add_title'),
            message: isEdit ? t('head.stu.confirm_edit_msg') : t('head.stu.confirm_add_msg'),
            confirmLabel: isEdit ? t('head.stu.update_btn') : t('head.stu.add_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.stu.student_number'), value: form.data.student_number },
                ...(form.data.lrn ? [{ label: t('head.stu.col_lrn'), value: form.data.lrn }] : []),
                { label: t('staff.free.slip_student_name'), value: fullName },
                { label: t('staff.free.slip_grade_section'), value: academicLine },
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
                        'lrn',
                        'first_name',
                        'middle_name',
                        'last_name',
                        'suffix',
                        'grade_level',
                        'strand',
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
            />

            <div className="ss-card-body space-y-4">
                {/* Row 1: Student Number & LRN */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                        <FieldLabel
                            icon={Hash}
                            required
                            value={form.data.student_number}
                            maxLength={50}
                        >
                            {t('head.stu.student_number')}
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
                        <FieldLabel icon={IdCard} required value={form.data.lrn} maxLength={20}>
                            {t('head.stu.lrn_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            inputMode="numeric"
                            required
                            maxLength={20}
                            pattern="[0-9]{1,20}"
                            value={form.data.lrn}
                            onChange={(e) => form.setData('lrn', e.target.value)}
                            placeholder="136472180001"
                            className="ss-input font-mono"
                        />
                        {form.errors.lrn && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.lrn}</p>
                        )}
                    </div>
                </div>

                {/* Row 2: First Name, Middle Name, Last Name, Suffix */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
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
                        <FieldError message={form.errors.first_name} />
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
                        <FieldError message={form.errors.middle_name} />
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
                        <FieldError message={form.errors.last_name} />
                    </div>

                    <div>
                        <FieldLabel icon={Tag} value={form.data.suffix} maxLength={20}>
                            {t('head.stu.suffix_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            list="ss-student-suffix-list"
                            maxLength={20}
                            placeholder={t('head.stu.suffix_placeholder')}
                            value={form.data.suffix}
                            onChange={(e) => form.setData('suffix', e.target.value)}
                            className="ss-input"
                        />
                        <datalist id="ss-student-suffix-list">
                            {SUFFIX_SUGGESTIONS.map((item) => (
                                <option key={item} value={item} />
                            ))}
                        </datalist>
                        {form.errors.suffix && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.suffix}</p>
                        )}
                    </div>
                </div>

                {/* Row 3: Grade Level, Strand, Section */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
                        <FieldError message={form.errors.grade_level} />
                    </div>

                    <div>
                        <FieldLabel
                            icon={BookOpen}
                            required
                            value={form.data.strand}
                            maxLength={60}
                        >
                            {t('head.stu.strand_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            list="ss-student-strand-list"
                            required
                            maxLength={60}
                            value={form.data.strand}
                            onChange={(e) => form.setData('strand', e.target.value)}
                            placeholder={t('head.stu.strand_placeholder')}
                            className="ss-input"
                        />
                        <datalist id="ss-student-strand-list">
                            {STRAND_SUGGESTIONS.map((item) => (
                                <option key={item} value={item} />
                            ))}
                        </datalist>
                        {form.errors.strand && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.strand}</p>
                        )}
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
                            placeholder="St. Matthew"
                            className="ss-input"
                        />
                        <FieldError message={form.errors.section} />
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

                    <div className="flex flex-wrap items-center gap-2">
                        {isEdit && (
                            <button
                                type="button"
                                disabled={form.processing}
                                onClick={onCancel || onDone}
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                                {t('common.cancel')}
                            </button>
                        )}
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
            </div>
        </form>
    );
}
