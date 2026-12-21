import { useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { Archive, FileText, FolderTree, Pencil, Plus, Save, X } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import FieldLabel from '../../../components/ui/FieldLabel';
import ActionButtons from '../../../components/ui/ActionButtons';
import { useConfirm } from '../../../components/ui/ConfirmationModal';

export default function CategoriesIndex({ categories = null }) {
    const [editingId, setEditingId] = useState(null);
    const confirm = useConfirm();
    const categoryRows = Array.isArray(categories) ? categories : categories?.data || [];

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: '',
        description: '',
        is_active: true,
    });

    const startEdit = (cat) => {
        setEditingId(cat.id);
        setData({
            name: cat.name,
            description: cat.description || '',
            is_active: !!cat.is_active,
        });
    };

    const cancelEdit = () => {
        setEditingId(null);
        reset();
    };

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: editingId ? 'Update Category?' : 'Create Inventory Category?',
            message: editingId
                ? 'Apply these updates to this inventory category?'
                : 'Add this new category to organize catalog products?',
            confirmLabel: editingId ? 'Update Category' : 'Create Category',
            tone: 'emerald',
            details: [{ label: 'Category', value: data.name }],
        });
        if (!ok) return;
        if (editingId) {
            put(`/head/inventory/categories/${editingId}`, {
                preserveScroll: true,
                onSuccess: () => cancelEdit(),
            });
        } else {
            post('/head/inventory/categories', {
                preserveScroll: true,
                onSuccess: () => reset(),
            });
        }
    };

    const archive = async (cat) => {
        const ok = await confirm({
            title: 'Archive Category to Recycle Bin?',
            message: 'This category will be archived and can be restored from the Recycle Bin.',
            confirmLabel: 'Move to Recycle Bin',
            tone: 'rose',
            details: [{ label: 'Category', value: cat.name }],
        });
        if (!ok) return;
        router.delete(`/head/inventory/categories/${cat.id}`, { preserveScroll: true });
    };

    return (
        <AppLayout title="Inventory Categories">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                    onSubmit={submit}
                    className="rounded-xl bg-white border border-emerald-100 p-5 space-y-4 h-fit"
                >
                    <h2 className="text-base font-bold text-slate-900">
                        {editingId ? 'Edit Category' : 'Add Category'}
                    </h2>

                    <div>
                        <FieldLabel icon={FolderTree} required value={data.name} maxLength={120}>
                            Category Name
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={120}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="ss-input"
                            placeholder="e.g., Art Materials"
                        />
                        {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <FieldLabel icon={FileText} value={data.description} maxLength={500}>
                            Description
                        </FieldLabel>
                        <textarea
                            rows={3}
                            maxLength={500}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Short description of items in this category..."
                            className="ss-textarea"
                        />
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600"
                        />
                        Active
                    </label>

                    <div className="flex gap-2">
                        <button
                            type="submit"
                            disabled={processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {editingId ? (
                                <Save className="h-3.5 w-3.5" />
                            ) : (
                                <Plus className="h-3.5 w-3.5" />
                            )}
                            {processing
                                ? 'Saving...'
                                : editingId
                                  ? 'Update Category'
                                  : 'Create Category'}
                        </button>
                        {editingId && (
                            <button
                                type="button"
                                onClick={cancelEdit}
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                                Cancel
                            </button>
                        )}
                    </div>
                </form>

                <div className="lg:col-span-2 rounded-xl bg-white border border-emerald-100 overflow-hidden h-fit">
                    <div className="p-5 overflow-x-auto">
                        <h2 className="text-base font-bold text-slate-900 mb-3">
                            Registered Categories
                        </h2>
                        <table className="w-full text-left border-collapse min-w-[520px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Name</th>
                                    <th className="py-2 px-3">Products</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 pl-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {categoryRows.map((cat) => (
                                    <tr key={cat.id} className="border-t border-slate-100">
                                        <td className="py-3 pr-3">
                                            <div className="font-semibold text-slate-900">
                                                {cat.name}
                                            </div>
                                            {cat.description && (
                                                <div className="text-[11px] text-slate-500">
                                                    {cat.description}
                                                </div>
                                            )}
                                        </td>
                                        <td className="py-3 px-3 font-mono">
                                            {cat.products_count ?? 0}
                                        </td>
                                        <td className="py-3 px-3">
                                            <span
                                                className={`px-2 py-0.5 rounded-full font-semibold ${
                                                    cat.is_active
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : 'bg-slate-200 text-slate-600'
                                                }`}
                                            >
                                                {cat.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                                            <ActionButtons
                                                actions={[
                                                    {
                                                        key: 'edit',
                                                        label: 'Edit Category',
                                                        icon: Pencil,
                                                        tone: 'default',
                                                        onClick: () => startEdit(cat),
                                                    },
                                                    {
                                                        key: 'archive',
                                                        label: 'Archive to Recycle Bin',
                                                        icon: Archive,
                                                        tone: 'rose',
                                                        onClick: () => archive(cat),
                                                    },
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                ))}
                                {categoryRows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No categories registered yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <ServerPagination paginator={categories} itemLabel="categories" />
                </div>
            </div>
        </AppLayout>
    );
}
