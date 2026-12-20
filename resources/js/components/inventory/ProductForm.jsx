import { useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Banknote,
    Barcode,
    Boxes,
    FileText,
    FolderTree,
    Hash,
    Image,
    Layers,
    Package,
    Ruler,
    Tag,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';

export default function ProductForm({
    product = null,
    categories = [],
    productTypes = [],
    onDone,
    onCancel,
}) {
    const isEdit = !!product;
    const { data, setData, post, transform, processing, errors, reset } = useForm({
        category_id: product?.category_id || '',
        sku: product?.sku || '',
        barcode: product?.barcode || '',
        name: product?.name || '',
        description: product?.description || '',
        product_type: product?.product_type || '',
        unit_of_measure: product?.unit_of_measure || 'pcs',
        cost_price: product?.cost_price !== undefined ? String(product.cost_price) : '0',
        selling_price: product?.selling_price !== undefined ? String(product.selling_price) : '0',
        initial_stock: '0',
        min_stock_level:
            product?.min_stock_level !== undefined ? String(product.min_stock_level) : '10',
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
            onSuccess: () => {
                if (!isEdit) reset();
                onDone?.();
            },
        });
    };

    return (
        <form
            onSubmit={submit}
            className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 space-y-4"
        >
            <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                    {isEdit ? `Edit Product: ${product.sku}` : 'Add Product to Master Catalog'}
                </h2>
                {(isEdit || onCancel) && (
                    <button
                        type="button"
                        onClick={onCancel || onDone}
                        className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                    >
                        {isEdit ? 'Cancel Editing' : 'Close Form'}
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                    <FieldLabel icon={Package} required value={data.name} maxLength={180}>
                        Product Name
                    </FieldLabel>
                    <input
                        type="text"
                        required
                        maxLength={180}
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        placeholder="e.g., Composition Notebook 80 Leaves"
                    />
                    {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                    <FieldLabel icon={Hash} required value={data.sku} maxLength={80}>
                        SKU
                    </FieldLabel>
                    <input
                        type="text"
                        required
                        maxLength={80}
                        value={data.sku}
                        onChange={(e) => setData('sku', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono uppercase"
                        placeholder="NB-100"
                    />
                    {errors.sku && <p className="text-xs text-rose-600 mt-1">{errors.sku}</p>}
                </div>

                <div>
                    <FieldLabel icon={Barcode} value={data.barcode} maxLength={100}>
                        Barcode
                    </FieldLabel>
                    <input
                        type="text"
                        maxLength={100}
                        value={data.barcode}
                        onChange={(e) => setData('barcode', e.target.value)}
                        placeholder="Auto-generated if blank"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                    />
                    {errors.barcode && (
                        <p className="text-xs text-rose-600 mt-1">{errors.barcode}</p>
                    )}
                </div>

                <div>
                    <FieldLabel icon={FolderTree} required>
                        Category
                    </FieldLabel>
                    <select
                        required
                        value={data.category_id}
                        onChange={(e) => setData('category_id', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                        <option value="" disabled>
                            Select category...
                        </option>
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
                    <FieldLabel icon={Layers} required>
                        Classification
                    </FieldLabel>
                    <select
                        required
                        value={data.product_type}
                        onChange={(e) => setData('product_type', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                    >
                        <option value="" disabled>
                            Select classification...
                        </option>
                        {productTypes.map((t) => (
                            <option key={t.value} value={t.value}>
                                {t.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <FieldLabel icon={Ruler} required value={data.unit_of_measure} maxLength={30}>
                        Unit (UOM)
                    </FieldLabel>
                    <input
                        type="text"
                        required
                        maxLength={30}
                        value={data.unit_of_measure}
                        onChange={(e) => setData('unit_of_measure', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        placeholder="pcs, box, ream"
                    />
                </div>

                <div>
                    <FieldLabel icon={AlertTriangle} required>
                        Min Stock Alert
                    </FieldLabel>
                    <input
                        type="number"
                        min={0}
                        required
                        placeholder="10"
                        value={data.min_stock_level}
                        onChange={(e) => setData('min_stock_level', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                </div>

                <div>
                    <FieldLabel icon={Banknote} required>
                        Cost Price (₱)
                    </FieldLabel>
                    <input
                        type="number"
                        step="0.01"
                        min={0}
                        required
                        placeholder="0.00"
                        value={data.cost_price}
                        onChange={(e) => setData('cost_price', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                </div>

                <div>
                    <FieldLabel icon={Tag} required>
                        Selling Price (₱)
                    </FieldLabel>
                    <input
                        type="number"
                        step="0.01"
                        min={0}
                        required
                        placeholder="0.00"
                        value={data.selling_price}
                        onChange={(e) => setData('selling_price', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                </div>

                {!isEdit && (
                    <div>
                        <FieldLabel icon={Boxes}>Opening Stock</FieldLabel>
                        <input
                            type="number"
                            min={0}
                            placeholder="0"
                            value={data.initial_stock}
                            onChange={(e) => setData('initial_stock', e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                    </div>
                )}

                <div>
                    <FieldLabel icon={Image}>Product Image</FieldLabel>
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
                <FieldLabel icon={FileText} value={data.description} maxLength={1000}>
                    Description
                </FieldLabel>
                <input
                    type="text"
                    maxLength={1000}
                    value={data.description}
                    onChange={(e) => setData('description', e.target.value)}
                    placeholder="Short product description or specifications..."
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
                    Active in Catalog
                </label>

                <button
                    type="submit"
                    disabled={processing}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                >
                    {processing ? 'Saving...' : isEdit ? 'Save Changes' : '+ Add Product'}
                </button>
            </div>
        </form>
    );
}
