import { Eye, X } from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function InspectionDetailModal({ tab, record, onClose }) {
    const { t } = usePreferences();
    if (!record) return null;

    const items = Array.isArray(record.items) ? record.items : [];

    const headerSubtitle =
        tab === 'inventory'
            ? `SKU: ${record.sku || '-'}`
            : tab === 'pos'
              ? `Receipt: ${record.receipt_number || '-'}`
              : tab === 'requisitions'
                ? `Ref: ${record.reference_number || '-'}`
                : record.name || '-';

    const summaryPairs = (() => {
        if (tab === 'inventory') {
            return [
                ['SKU', record.sku],
                ['Barcode', record.barcode || '-'],
                ['Product', record.name],
                ['Category', record.category?.name || '-'],
                ['Type', String(record.product_type || '').replaceAll('_', ' ')],
                ['Unit', record.unit_of_measure || 'pcs'],
                ['Stock / Min', `${record.stock_quantity} / ${record.min_stock_level}`],
                [
                    'Cost / Selling',
                    `${formatCurrency(record.cost_price)} / ${formatCurrency(record.selling_price)}`,
                ],
            ];
        }
        if (tab === 'pos') {
            return [
                ['Receipt #', record.receipt_number],
                ['Shift #', record.shift?.shift_number || '-'],
                ['Cashier', record.cashier?.name || '-'],
                ['Customer', record.customer_name || 'Walk-in'],
                ['Status', String(record.status || '').toUpperCase()],
                ['Total', formatCurrency(record.total_amount)],
                [
                    'Tendered / Change',
                    `${formatCurrency(record.amount_tendered)} / ${formatCurrency(record.change_amount)}`,
                ],
                ['School Year', record.school_year?.name || '-'],
            ];
        }
        if (tab === 'requisitions') {
            return [
                ['Reference #', record.reference_number],
                ['Department', record.department?.name || '-'],
                ['Requester', record.requester_name],
                [
                    'Status',
                    String(record.status || '')
                        .replaceAll('_', ' ')
                        .toUpperCase(),
                ],
                ['Purpose', record.purpose || '-'],
                ['Reviewed By', record.reviewer?.name || '-'],
                ['Released By', record.releaser?.name || '-'],
                ['Received By', record.received_by_name || '-'],
            ];
        }
        return [
            ['Campaign', record.name],
            ['School Year', record.school_year?.name || '-'],
            ['Target Grade', record.target_grade_level || t('head.free.all_grades')],
            ['Target Section', record.target_section || 'All'],
            ['Schedule', `${formatDate(record.starts_at)} → ${formatDate(record.ends_at)}`],
            ['Status', record.is_active ? t('head.cat.active') : t('head.cat.inactive')],
            ['Total Claims', String(record.claims_count ?? 0)],
            ['Created By', record.creator?.name || '-'],
        ];
    })();

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-slate-200 text-slate-700 shrink-0">
                            <Eye className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 truncate">
                                {t('admin.insp.modal_title')}
                            </h3>
                            <p className="text-[11px] font-mono text-slate-500 truncate">
                                {headerSubtitle}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {summaryPairs.map(([label, val]) => (
                            <div key={label} className="rounded-xl bg-slate-50 p-3">
                                <dt className="text-[11px] font-semibold uppercase text-slate-400">
                                    {label}
                                </dt>
                                <dd className="mt-1 font-semibold text-slate-900 break-words">
                                    {val}
                                </dd>
                            </div>
                        ))}
                    </dl>

                    {tab === 'inventory' && record.description && (
                        <div className="rounded-xl bg-slate-50 p-3">
                            <p className="text-[11px] font-semibold uppercase text-slate-400">
                                Description
                            </p>
                            <p className="mt-1 text-slate-700">{record.description}</p>
                        </div>
                    )}

                    {tab !== 'inventory' && (
                        <div>
                            <p className="text-[11px] font-semibold uppercase text-slate-400 mb-2">
                                {t('admin.insp.modal_items')} ({items.length})
                            </p>
                            {items.length === 0 ? (
                                <p className="text-slate-500 italic">
                                    {t('admin.insp.modal_no_items')}
                                </p>
                            ) : (
                                <div className="rounded-xl border border-slate-200 overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px]">
                                            <tr>
                                                <th className="px-3 py-2">SKU / Product</th>
                                                {tab === 'pos' && (
                                                    <>
                                                        <th className="px-3 py-2 text-right">
                                                            Qty
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                            Unit Price
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                            Line Total
                                                        </th>
                                                    </>
                                                )}
                                                {tab === 'requisitions' && (
                                                    <>
                                                        <th className="px-3 py-2 text-right">
                                                            Requested
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                            Approved
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                            Released
                                                        </th>
                                                    </>
                                                )}
                                                {tab === 'free_supplies' && (
                                                    <th className="px-3 py-2 text-right">
                                                        Qty / Student
                                                    </th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="px-3 py-2">
                                                        <div className="font-semibold text-slate-900">
                                                            {item.product?.name || '-'}
                                                        </div>
                                                        <div className="font-mono text-[10px] text-slate-400">
                                                            {item.product?.sku || ''}
                                                        </div>
                                                    </td>
                                                    {tab === 'pos' && (
                                                        <>
                                                            <td className="px-3 py-2 text-right font-mono">
                                                                {item.quantity}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono">
                                                                {formatCurrency(item.unit_price)}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono font-semibold">
                                                                {formatCurrency(item.line_total)}
                                                            </td>
                                                        </>
                                                    )}
                                                    {tab === 'requisitions' && (
                                                        <>
                                                            <td className="px-3 py-2 text-right font-mono">
                                                                {item.requested_qty}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono">
                                                                {item.approved_qty ?? '-'}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono font-semibold">
                                                                {item.released_qty ?? 0}
                                                            </td>
                                                        </>
                                                    )}
                                                    {tab === 'free_supplies' && (
                                                        <td className="px-3 py-2 text-right font-mono font-semibold">
                                                            {item.quantity_per_student}
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="ss-btn border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                    >
                        <X className="h-3.5 w-3.5" />
                        {t('common.close')}
                    </button>
                </div>
            </div>
        </div>
    );
}
