import { useEffect, useRef, useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AppLayout from '../../../layouts/AppLayout';

export default function ProductsIndex({
    products,
    categories = [],
    productTypes = [],
    filters = {},
    stats = {},
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [categoryId, setCategoryId] = useState(filters.category_id || '');
    const [productType, setProductType] = useState(filters.product_type || '');
    const [stockState, setStockState] = useState(filters.stock_state || '');
    const [editingProduct, setEditingProduct] = useState(null);
    const firstRender = useRef(true);

    const form = useForm({
        category_id: categories[0]?.id || '',
        sku: '',
        barcode: '',
        name: '',
        description: '',
        image: null,
        product_type: productTypes[0]?.value || 'school_supply_sale',
        unit_of_measure: 'pcs',
        cost_price: '0',
        selling_price: '0',
        initial_stock: '0',
        min_stock_level: '10',
        is_active: true,
    });

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const t = setTimeout(() => {
            router.get(
                '/head/inventory/products',
                {
                    search: search || undefined,
                    category_id: categoryId || undefined,
                    product_type: productType || undefined,
                    stock_state: stockState || undefined,
                },
                { preserveState: true, replace: true }
            );
        }, 350);
        return () => clearTimeout(t);
    }, [search, categoryId, productType, stockState]);

    const startEdit = (p) => {
        setEditingProduct(p);
        form.setData({
            category_id: p.category_id,
            sku: p.sku,
            barcode: p.barcode || '',
            name: p.name,
            description: p.description || '',
            image: null,
            product_type: p.product_type,
            unit_of_measure: p.unit_of_measure,
            cost_price: String(p.cost_price),
            selling_price: String(p.selling_price),
            initial_stock: '0',
            min_stock_level: String(p.min_stock_level),
            is_active: !!p.is_active,
        });
    };

    const cancelEdit = () => {
        setEditingProduct(null);
        form.reset();
    };

    const submit = (e) => {
        e.preventDefault();
        form.transform((d) => ({ ...d, is_active: d.is_active ? 1 : 0 }));
        const target = editingProduct
            ? `/head/inventory/products/${editingProduct.id}`
            : '/head/inventory/products';
        form.post(target, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => cancelEdit(),
        });
    };

    const archive = (p) => {
        if (window.confirm(`Move "${p.name}" to Recycle Bin?`)) {
            router.delete(`/head/inventory/products/${p.id}`, { preserveScroll: true });
        }
    };

    const rows = products?.data || [];

    return (
        <AppLayout title="Master Product Catalog">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Total Catalog Items
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1">{stats.total ?? 0}</p>
                </div>
                <div className="rounded-xl bg-white border border-amber-200 p-4">
                    <p className="text-xs font-semibold uppercase text-amber-600">
                        Low Stock Alerts
                    </p>
                    <p className="text-2xl font-bold text-amber-700 mt-1">{stats.low_stock ?? 0}</p>
                </div>
                <div className="rounded-xl bg-white border border-rose-200 p-4">
                    <p className="text-xs font-semibold uppercase text-rose-600">Out of Stock</p>
                    <p className="text-2xl font-bold text-rose-700 mt-1">
                        {stats.out_of_stock ?? 0}
                    </p>
                </div>
            </div>

            <form
                onSubmit={submit}
                className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 space-y-4"
            >
                <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                        {editingProduct
                            ? `Edit Product: ${editingProduct.sku}`
                            : 'Add Product to Master Catalog'}
                    </h2>
                    {editingProduct && (
                        <button
                            type="button"
                            onClick={cancelEdit}
                            className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                        >
                            Cancel Editing
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Product Name
                        </label>
                        <input
                            type="text"
                            required
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                        {form.errors.name && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.name}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">SKU</label>
                        <input
                            type="text"
                            required
                            value={form.data.sku}
                            onChange={(e) => form.setData('sku', e.target.value)}
                            placeholder="NB-100"
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                        />
                        {form.errors.sku && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.sku}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Barcode (auto if blank)
                        </label>
                        <input
                            type="text"
                            value={form.data.barcode}
                            onChange={(e) => form.setData('barcode', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                        />
                        {form.errors.barcode && (
                            <p className="text-xs text-rose-600 mt-1">{form.errors.barcode}</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Category
                        </label>
                        <select
                            required
                            value={form.data.category_id}
                            onChange={(e) => form.setData('category_id', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            {categories.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Classification
                        </label>
                        <select
                            value={form.data.product_type}
                            onChange={(e) => form.setData('product_type', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                        >
                            {productTypes.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Unit (UOM)
                        </label>
                        <input
                            type="text"
                            required
                            value={form.data.unit_of_measure}
                            onChange={(e) => form.setData('unit_of_measure', e.target.value)}
                            placeholder="pcs, box, ream"
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Cost Price (₱)
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={form.data.cost_price}
                            onChange={(e) => form.setData('cost_price', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Selling Price (₱)
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            required
                            value={form.data.selling_price}
                            onChange={(e) => form.setData('selling_price', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    {!editingProduct && (
                        <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                                Opening Stock
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={form.data.initial_stock}
                                onChange={(e) => form.setData('initial_stock', e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                            />
                        </div>
                    )}
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Min Stock Alert
                        </label>
                        <input
                            type="number"
                            min="0"
                            required
                            value={form.data.min_stock_level}
                            onChange={(e) => form.setData('min_stock_level', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                    <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Product Image (Optional)
                        </label>
                        <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => form.setData('image', e.target.files?.[0] || null)}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-1.5 file:font-semibold file:text-emerald-700"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.data.is_active}
                            onChange={(e) => form.setData('is_active', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600"
                        />
                        Active in Catalog
                    </label>
                    <button
                        type="submit"
                        disabled={form.processing}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                    >
                        {form.processing
                            ? 'Saving...'
                            : editingProduct
                              ? 'Save Changes'
                              : '+ Add Product'}
                    </button>
                </div>
            </form>

            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, SKU, or barcode..."
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>
                <select
                    value={productType}
                    onChange={(e) => setProductType(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                >
                    <option value="">All Classifications</option>
                    {productTypes.map((t) => (
                        <option key={t.value} value={t.value}>
                            {t.label}
                        </option>
                    ))}
                </select>
                <select
                    value={stockState}
                    onChange={(e) => setStockState(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                >
                    <option value="">All Stock Levels</option>
                    <option value="low">Low Stock</option>
                    <option value="out">Out of Stock</option>
                </select>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 p-5 overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                    <thead>
                        <tr className="border-b border-slate-200 uppercase text-slate-500">
                            <th className="py-2 pr-3">Product</th>
                            <th className="py-2 px-3">SKU / Barcode</th>
                            <th className="py-2 px-3">Type</th>
                            <th className="py-2 px-3 text-right">Cost / Sell</th>
                            <th className="py-2 px-3 text-right">Stock</th>
                            <th className="py-2 pl-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((p) => {
                            const isLow = p.stock_quantity <= p.min_stock_level;
                            return (
                                <tr key={p.id} className="border-t border-slate-100">
                                    <td className="py-3 pr-3">
                                        <div className="flex items-center gap-2.5">
                                            {p.image_path ? (
                                                <img
                                                    src={`/storage/${p.image_path}`}
                                                    alt={p.name}
                                                    className="h-9 w-9 rounded-lg object-cover border border-slate-200"
                                                />
                                            ) : (
                                                <span className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-700 font-bold flex items-center justify-center text-[11px]">
                                                    {p.name.slice(0, 2).toUpperCase()}
                                                </span>
                                            )}
                                            <div>
                                                <div className="font-semibold text-slate-900">
                                                    {p.name}
                                                </div>
                                                <div className="text-[11px] text-slate-500">
                                                    {p.category?.name} · {p.unit_of_measure}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-3 px-3 font-mono">
                                        <div>{p.sku}</div>
                                        <div className="text-[11px] text-slate-400">
                                            {p.barcode}
                                        </div>
                                    </td>
                                    <td className="py-3 px-3">
                                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium capitalize">
                                            {String(p.product_type).replaceAll('_', ' ')}
                                        </span>
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono">
                                        ₱{Number(p.cost_price).toFixed(2)} / ₱
                                        {Number(p.selling_price).toFixed(2)}
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono">
                                        <span
                                            className={`px-2 py-0.5 rounded-full font-bold ${
                                                p.stock_quantity <= 0
                                                    ? 'bg-rose-100 text-rose-700'
                                                    : isLow
                                                      ? 'bg-amber-100 text-amber-800'
                                                      : 'bg-emerald-100 text-emerald-800'
                                            }`}
                                        >
                                            {p.stock_quantity} / {p.min_stock_level}
                                        </span>
                                    </td>
                                    <td className="py-3 pl-3 text-right whitespace-nowrap space-x-2">
                                        <button
                                            type="button"
                                            onClick={() => startEdit(p)}
                                            className="rounded border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 cursor-pointer"
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => archive(p)}
                                            className="rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 font-semibold text-rose-700 cursor-pointer"
                                        >
                                            Archive
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={6} className="py-6 text-center text-sm text-slate-500">
                                    No products found. Add your first item above.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>

                {products?.links?.length > 3 && (
                    <div className="mt-4 flex flex-wrap gap-1.5 justify-end">
                        {products.links.map((link, idx) =>
                            link.url ? (
                                <Link
                                    key={idx}
                                    href={link.url}
                                    preserveState
                                    className={`px-2.5 py-1 rounded text-xs font-medium border ${
                                        link.active
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-white text-slate-700 border-slate-300'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ) : (
                                <span
                                    key={idx}
                                    className="px-2.5 py-1 rounded text-xs text-slate-400 border border-slate-200"
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            )
                        )}
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
