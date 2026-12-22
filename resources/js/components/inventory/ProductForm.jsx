import { useMemo } from 'react';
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
    PackagePlus,
    Pencil,
    Plus,
    Ruler,
    Save,
    Tag,
    X,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import PremiumSelect from '../ui/PremiumSelect';
import { useConfirm } from '../ui/ConfirmationModal';

export default function ProductForm({
    product = null,
    categories = [],
    productTypes = [],
    onDone,
    onCancel,
}) {
    const isEdit = !!product;
    const confirm = useConfirm();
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

    const categoryOptions = useMemo(
        () => categories.map((cat) => ({ value: cat.id, label: cat.name })),
        [categories]
    );

    const typeOptions = useMemo(
        () => productTypes.map((t) => ({ value: t.value, label: t.label })),
        [productTypes]
    );

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: isEdit ? 'Save Product Changes?' : 'Add Product to Master Catalog?',
            message: isEdit
                ? 'Updated product details and pricing will apply immediately across inventory and POS.'
                : 'This product will be added to the Master Catalog and made available in its classification.',
            confirmLabel: isEdit ? 'Save Changes' : 'Add Product',
            tone: 'emerald',
            details: [
                { label: 'SKU', value: data.sku },
                { label: 'Product Name', value: data.name },
                {
                    label: 'Cost / Sell',
                    value: `₱${Number(data.cost_price || 0).toFixed(2)} / ₱${Number(data.selling_price || 0).toFixed(2)}`,
                },
            ],
        });
        if (!ok) return;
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
        <form onSubmit={submit} className="ss-card p-5 mb-6 space-y-4">
            <CardHeader
                icon={isEdit ? Pencil : PackagePlus}
                title={isEdit ? `Edit Product: ${product.sku}` : 'Add Product to Master Catalog'}
                tone={isEdit ? 'amber' : 'emerald'}
                bordered={false}
                action={
                    (isEdit || onCancel) && (
                        <button
                            type="button"
                            onClick={onCancel || onDone}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                            {isEdit ? 'Cancel Editing' : 'Close Form'}
                        </button>
                    )
                }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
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
                        className="ss-input"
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
                        className="ss-input font-mono uppercase"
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
                        className="ss-input font-mono"
                    />
                    {errors.barcode && (
                        <p className="text-xs text-rose-600 mt-1">{errors.barcode}</p>
                    )}
                </div>

                <div>
                    <FieldLabel icon={FolderTree} required>
                        Category
                    </FieldLabel>
                    <PremiumSelect
                        required
                        searchable
                        value={data.category_id}
                        onChange={(val) => setData('category_id', val)}
                        options={categoryOptions}
                        placeholder="Select category..."
                        searchPlaceholder="Search category..."
                    />
                    {errors.category_id && (
                        <p className="text-xs text-rose-600 mt-1">{errors.category_id}</p>
                    )}
                </div>

                <div>
                    <FieldLabel icon={Layers} required>
                        Classification
                    </FieldLabel>
                    <PremiumSelect
                        required
                        searchable={false}
                        value={data.product_type}
                        onChange={(val) => setData('product_type', val)}
                        options={typeOptions}
                        placeholder="Select classification..."
                    />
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
                        className="ss-input"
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
                        className="ss-input font-mono"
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
                        className="ss-input font-mono"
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
                        className="ss-input font-mono"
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
                            className="ss-input font-mono"
                        />
                    </div>
                )}

                <div className={isEdit ? 'sm:col-span-2' : ''}>
                    <FieldLabel icon={Image}>Product Image</FieldLabel>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setData('image', e.target.files?.[0] || null)}
                        className="ss-file"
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
                    className="ss-input"
                />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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
                    className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                    {isEdit ? <Save className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {processing ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Product'}
                </button>
            </div>
        </form>
    );
}
