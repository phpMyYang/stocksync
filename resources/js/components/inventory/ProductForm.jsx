import { useForm } from '@inertiajs/react';

export default function ProductForm({
    product = null,
    categories = [],
    productTypes = [],
    onDone,
}) {
    const isEdit = !!product;
    const { data, setData, post, transform, processing, errors } = useForm({
        category_id: product?.category_id || categories[0]?.id || '',
        sku: product?.sku || '',
        barcode: product?.barcode || '',
        name: product?.name || '',
        description: product?.description || '',
        product_type: product?.product_type || productTypes[0]?.value || 'school_supply_sale',
        unit_of_measure: product?.unit_of_measure || 'pcs',
        cost_price: product?.cost_price ?? '0',
        selling_price: product?.selling_price ?? '0',
        initial_stock: '0',
        min_stock_level: product?.min_stock_level ?? '10',
        is_active: product ? !!product.is_active : true,
        image: null,
    });

    const submit = (e) => {
        e.preventDefault();
        transform((form) => ({
            ...form,
            is_active: form.is_active ? 1 : 0,
        }));

        const url = isEdit ? `/head/inventory/products/${product.id}` : '/head/inventory/products';
        post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => onDone?.(),
        });
    };

    return (
        <form
            onSubmit={submit}
            className="rounded-xl bg-white border border-emerald-200 p-5 mb-6 space-y-4"
        >
            <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                    {isEdit ? `Edit Product: ${product.name}` : 'Add Product to Master Catalog'}
                </h2>
                <button
                    type="button"
                    onClick={onDone}
                    className="text-xs font-semibold text-slate-500 hover:underline cursor-pointer"
                >
                    Close Form
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">SKU</label>
                    <input
                        type="text"
                        required
                        value={data.sku}
                        onChange={(e) => setData('sku', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase"
                        placeholder="NB-001"
                    />
                    {errors.sku && <p className="text-xs text-rose-600 mt-1">{errors.sku}</p>}
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Barcode (Leave blank to auto)
                    </label>
                    <input
                        type="text"
                        value={data.barcode}
                        onChange={(e) => setData('barcode', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                    />
                    {errors.barcode && (
                        <p className="text-xs text-rose-600 mt-1">{errors.barcode}</p>
                    )}
                </div>

                <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Product Name
                    </label>
                    <input
                        type="text"
                        required
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        placeholder="Composition Notebook 80 Leaves"
                    />
                    {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Category
                    </label>
                    <select
                        required
                        value={data.category_id}
                        onChange={(e) => setData('category_id', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                        <option value="">Select category</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                    {errors.category_id && (
                        <p className="text-xs text-rose-600 mt-1">{errors.category_id}</p>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Product Type
                    </label>
                    <select
                        required
                        value={data.product_type}
                        onChange={(e) => setData('product_type', e.target.value)}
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
                        Unit of Measure
                    </label>
                    <input
                        type="text"
                        required
                        value={data.unit_of_measure}
                        onChange={(e) => setData('unit_of_measure', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        placeholder="pcs / box / ream"
                    />
                </div>

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Min Stock Alert
                    </label>
                    <input
                        type="number"
                        min={0}
                        required
                        value={data.min_stock_level}
                        onChange={(e) => setData('min_stock_level', e.target.value)}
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
                        min={0}
                        required
                        value={data.cost_price}
                        onChange={(e) => setData('cost_price', e.target.value)}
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
                        min={0}
                        required
                        value={data.selling_price}
                        onChange={(e) => setData('selling_price', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                </div>

                {!isEdit && (
                    <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                            Initial Stock
                        </label>
                        <input
                            type="number"
                            min={0}
                            value={data.initial_stock}
                            onChange={(e) => setData('initial_stock', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                )}

                <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                        Product Image (Optional)
                    </label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setData('image', e.target.files?.[0] || null)}
                        className="block w-full text-xs text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-2.5 file:py-1.5 file:font-semibold file:text-emerald-700"
                    />
                    {errors.image && <p className="text-xs text-rose-600 mt-1">{errors.image}</p>}
                </div>
            </div>

            <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                    Description (Optional)
                </label>
                <input
                    type="text"
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={!!data.is_active}
                        onChange={(e) => setData('is_active', e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600"
                    />
                    Active in catalog
                </label>

                <button
                    type="submit"
                    disabled={processing}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                >
                    {processing ? 'Saving...' : isEdit ? 'Update Product' : 'Create Product'}
                </button>
            </div>
        </form>
    );
}
