import { useEffect, useMemo, useState } from 'react';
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
    Plus,
    RotateCcw,
    Ruler,
    Save,
    Tag,
    Trash2,
    X,
} from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import FieldError from '../ui/FieldError';
import PremiumSelect from '../ui/PremiumSelect';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function ProductForm({
    product = null,
    categories = [],
    productTypes = [],
    onDone,
    onCancel,
}) {
    const { t } = usePreferences();
    const isEdit = !!product;
    const confirm = useConfirm();
    const [imagePreviewUrl, setImagePreviewUrl] = useState(null);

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
        remove_image: false,
    });

    useEffect(() => {
        if (!data.image) {
            setImagePreviewUrl(null);
            return undefined;
        }
        const url = URL.createObjectURL(data.image);
        setImagePreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [data.image]);

    const currentImageSrc =
        imagePreviewUrl ||
        (!data.remove_image && product?.image_path ? `/storage/${product.image_path}` : null);

    const categoryOptions = useMemo(
        () => categories.map((cat) => ({ value: cat.id, label: cat.name })),
        [categories]
    );

    const typeOptions = useMemo(
        () => productTypes.map((pt) => ({ value: pt.value, label: pt.label })),
        [productTypes]
    );

    const submit = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: isEdit ? t('head.prod.edit_confirm_title') : t('head.prod.add_confirm_title'),
            message: isEdit ? t('head.prod.edit_confirm_msg') : t('head.prod.add_confirm_msg'),
            confirmLabel: isEdit ? t('head.prod.save_btn') : t('head.prod.add_btn'),
            tone: 'emerald',
            details: [
                { label: t('head.prod.sku_label'), value: data.sku },
                { label: t('head.prod.name_label'), value: data.name },
                {
                    label: t('head.prod.col_cost_sell'),
                    value: `${formatCurrency(data.cost_price)} / ${formatCurrency(data.selling_price)}`,
                },
            ],
        });
        if (!ok) return;
        transform((form) => ({
            ...form,
            is_active: form.is_active ? 1 : 0,
            remove_image: form.remove_image ? 1 : 0,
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
        <form onSubmit={submit} className="ss-card overflow-hidden mb-6">
            <CardHeader
                icon={Package}
                title={
                    isEdit
                        ? t('head.prod.form_edit_title', { sku: product.sku })
                        : t('head.prod.form_add_title')
                }
                subtitle={t('head.prod.form_sub')}
                tone={isEdit ? 'amber' : 'emerald'}
            />

            <div className="ss-card-body space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="sm:col-span-2">
                        <FieldLabel icon={Package} required value={data.name} maxLength={180}>
                            {t('head.prod.name_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={180}
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            className="ss-input"
                            placeholder={t('head.prod.name_placeholder')}
                        />
                        {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <FieldLabel icon={Hash} required value={data.sku} maxLength={80}>
                            {t('head.prod.sku_label')}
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
                            {t('head.prod.barcode_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            maxLength={100}
                            value={data.barcode}
                            onChange={(e) => setData('barcode', e.target.value)}
                            placeholder={t('head.prod.barcode_placeholder')}
                            className="ss-input font-mono"
                        />
                        {errors.barcode && (
                            <p className="text-xs text-rose-600 mt-1">{errors.barcode}</p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={FolderTree} required>
                            {t('head.prod.category_label')}
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable
                            value={data.category_id}
                            onChange={(val) => setData('category_id', val)}
                            options={categoryOptions}
                            placeholder={t('head.prod.category_placeholder')}
                            searchPlaceholder={t('head.prod.cat_search')}
                        />
                        {errors.category_id && (
                            <p className="text-xs text-rose-600 mt-1">{errors.category_id}</p>
                        )}
                    </div>

                    <div>
                        <FieldLabel icon={Layers} required>
                            {t('head.prod.class_label')}
                        </FieldLabel>
                        <PremiumSelect
                            required
                            searchable={false}
                            value={data.product_type}
                            onChange={(val) => setData('product_type', val)}
                            options={typeOptions}
                            placeholder={t('head.prod.class_placeholder')}
                        />
                        <FieldError message={errors.product_type} />
                    </div>

                    <div>
                        <FieldLabel
                            icon={Ruler}
                            required
                            value={data.unit_of_measure}
                            maxLength={30}
                        >
                            {t('head.prod.uom_label')}
                        </FieldLabel>
                        <input
                            type="text"
                            required
                            maxLength={30}
                            value={data.unit_of_measure}
                            onChange={(e) => setData('unit_of_measure', e.target.value)}
                            className="ss-input"
                            placeholder={t('head.prod.uom_placeholder')}
                        />
                        <FieldError message={errors.unit_of_measure} />
                    </div>

                    <div>
                        <FieldLabel icon={AlertTriangle} required>
                            {t('head.prod.min_stock_label')}
                        </FieldLabel>
                        <input
                            type="number"
                            min={0}
                            max={1000000}
                            required
                            placeholder="10"
                            value={data.min_stock_level}
                            onChange={(e) => setData('min_stock_level', e.target.value)}
                            className="ss-input font-mono"
                        />
                        <FieldError message={errors.min_stock_level} />
                    </div>

                    <div>
                        <FieldLabel icon={Banknote} required>
                            {t('head.prod.cost_label')}
                        </FieldLabel>
                        <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={99999999.99}
                            required
                            placeholder="0.00"
                            value={data.cost_price}
                            onChange={(e) => setData('cost_price', e.target.value)}
                            className="ss-input font-mono"
                        />
                        <FieldError message={errors.cost_price} />
                    </div>

                    <div>
                        <FieldLabel icon={Tag} required>
                            {t('head.prod.sell_label')}
                        </FieldLabel>
                        <input
                            type="number"
                            step="0.01"
                            min={0}
                            max={99999999.99}
                            required
                            placeholder="0.00"
                            value={data.selling_price}
                            onChange={(e) => setData('selling_price', e.target.value)}
                            className="ss-input font-mono"
                        />
                        <FieldError message={errors.selling_price} />
                    </div>

                    {!isEdit && (
                        <div>
                            <FieldLabel icon={Boxes}>
                                {t('head.prod.opening_stock_label')}
                            </FieldLabel>
                            <input
                                type="number"
                                min={0}
                                max={1000000}
                                placeholder="0"
                                value={data.initial_stock}
                                onChange={(e) => setData('initial_stock', e.target.value)}
                                className="ss-input font-mono"
                            />
                            <FieldError message={errors.initial_stock} />
                        </div>
                    )}

                    <div className={isEdit ? 'sm:col-span-2' : ''}>
                        <FieldLabel icon={Image}>{t('head.prod.image_label')}</FieldLabel>
                        <div className="flex items-center gap-2.5">
                            {currentImageSrc && (
                                <img
                                    src={currentImageSrc}
                                    alt={data.name || 'Product preview'}
                                    className="h-10 w-10 rounded-lg object-cover border border-emerald-200 dark:border-emerald-800 shrink-0"
                                />
                            )}
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => {
                                    const file = e.target.files?.[0] || null;
                                    setData('image', file);
                                    if (file) setData('remove_image', false);
                                }}
                                className="ss-file flex-1 min-w-0"
                            />
                            {isEdit && product?.image_path && !data.image && (
                                <button
                                    type="button"
                                    onClick={() => setData('remove_image', !data.remove_image)}
                                    title={
                                        data.remove_image
                                            ? t('head.prod.undo_remove_image')
                                            : t('head.prod.remove_image')
                                    }
                                    className={`ss-btn-sm shrink-0 ${
                                        data.remove_image
                                            ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                            : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                    }`}
                                >
                                    {data.remove_image ? (
                                        <RotateCcw className="h-3.5 w-3.5" />
                                    ) : (
                                        <Trash2 className="h-3.5 w-3.5" />
                                    )}
                                    <span className="hidden sm:inline">
                                        {data.remove_image
                                            ? t('head.prod.undo_remove_image')
                                            : t('head.prod.remove_image')}
                                    </span>
                                </button>
                            )}
                        </div>
                        {data.remove_image && (
                            <p className="text-[11px] text-amber-600 mt-1">
                                {t('head.prod.image_marked_remove')}
                            </p>
                        )}
                        {errors.image && (
                            <p className="text-xs text-rose-600 mt-1">{errors.image}</p>
                        )}
                    </div>
                </div>

                <div>
                    <FieldLabel icon={FileText} value={data.description} maxLength={1000}>
                        {t('head.prod.desc_label')}
                    </FieldLabel>
                    <input
                        type="text"
                        maxLength={1000}
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        placeholder={t('head.prod.desc_placeholder')}
                        className="ss-input"
                    />
                    <FieldError message={errors.description} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={!!data.is_active}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="rounded border-slate-300 text-emerald-600"
                        />
                        {t('head.prod.active_toggle')}
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                        {(isEdit || onCancel) && (
                            <button
                                type="button"
                                disabled={processing}
                                onClick={onCancel || onDone}
                                className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <X className="h-3.5 w-3.5" />
                                {isEdit ? t('common.cancel') : t('common.close')}
                            </button>
                        )}

                        <button
                            type="submit"
                            disabled={processing}
                            className="ss-btn bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            {isEdit ? (
                                <Save className="h-3.5 w-3.5" />
                            ) : (
                                <Plus className="h-3.5 w-3.5" />
                            )}
                            {processing
                                ? t('staff.stock.saving')
                                : isEdit
                                  ? t('head.prod.save_btn')
                                  : t('head.prod.add_btn')}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
}
