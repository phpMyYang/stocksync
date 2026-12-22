import { router } from '@inertiajs/react';
import EmptyState from '../../../components/ui/EmptyState';
import { ClipboardList, Eye, Gift, Package, ShoppingCart } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { getRowOffset } from '../../../components/ui/TableUtils';

const TABS = [
    { id: 'inventory', label: 'Inventory Catalog', icon: Package },
    { id: 'pos', label: 'POS Sales', icon: ShoppingCart },
    { id: 'requisitions', label: 'Dept Requisitions', icon: ClipboardList },
    { id: 'free_supplies', label: 'Free Supply Campaigns', icon: Gift },
];

export default function SupportInspectionIndex({ activeTab = 'inventory', records = null }) {
    const rows = Array.isArray(records) ? records : records?.data || [];
    const rowOffset = getRowOffset(records);

    const switchTab = (tab) => {
        router.get('/admin/inspection', { tab }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout title="Support / Read-Only Operational Inspection">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 mb-5 text-xs text-emerald-900">
                <strong>Read-Only Mode:</strong> This inspection view lets System Admins debug
                operational data reported by Head or Staff without modifying live inventory, POS, or
                requisition records.
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
                {TABS.map((t) => {
                    const Icon = t.icon;
                    return (
                        <button
                            key={t.id}
                            type="button"
                            onClick={() => switchTab(t.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                                activeTab === t.id
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-emerald-100 text-slate-700 hover:bg-emerald-50'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            {t.label}
                        </button>
                    );
                })}
            </div>

            <div className="ss-card overflow-hidden">
                <div className="p-5">
                    {rows.length === 0 ? (
                        <EmptyState
                            icon={Eye}
                            tone="slate"
                            title="No operational records yet"
                            description="Once Head or Staff record activity in this module, read-only diagnostic rows will appear here."
                        />
                    ) : activeTab === 'inventory' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>SKU</th>
                                        <th>Product</th>
                                        <th>Category</th>
                                        <th>Type</th>
                                        <th className="text-right">Stock / Min</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((item, idx) => (
                                        <tr key={item.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono">{item.sku}</td>
                                            <td className="py-2.5 px-3 font-semibold text-slate-900">
                                                {item.name}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {item.category?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3 uppercase">
                                                {item.product_type}
                                            </td>
                                            <td className="py-2.5 pl-3 text-right font-mono">
                                                {item.stock_quantity} / {item.min_stock_level}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : activeTab === 'pos' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Receipt #</th>
                                        <th>Shift</th>
                                        <th>Cashier</th>
                                        <th>Status</th>
                                        <th className="text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((sale, idx) => (
                                        <tr key={sale.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono">
                                                {sale.receipt_number}
                                            </td>
                                            <td className="py-2.5 px-3 font-mono">
                                                {sale.shift?.shift_number || '-'}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {sale.cashier?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3 uppercase">{sale.status}</td>
                                            <td className="py-2.5 pl-3 text-right font-semibold">
                                                {sale.total_amount}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : activeTab === 'requisitions' ? (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Reference #</th>
                                        <th>Department</th>
                                        <th>Requester</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((req, idx) => (
                                        <tr key={req.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-mono">
                                                {req.reference_number}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {req.department?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3">{req.requester_name}</td>
                                            <td className="py-2.5 pl-3 uppercase">{req.status}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="ss-table-wrap">
                            <table className="ss-table min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th className="ss-th-num">#</th>
                                        <th>Campaign</th>
                                        <th>School Year</th>
                                        <th>Target Grade</th>
                                        <th className="text-right">Claims</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((c, idx) => (
                                        <tr key={c.id}>
                                            <td className="ss-td-num">{rowOffset + idx + 1}</td>
                                            <td className="py-2.5 pr-3 font-semibold text-slate-900">
                                                {c.name}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {c.school_year?.name || '-'}
                                            </td>
                                            <td className="py-2.5 px-3">
                                                {c.target_grade_level || 'All Grades'}
                                            </td>
                                            <td className="py-2.5 pl-3 text-right font-mono">
                                                {c.claims_count ?? 0}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                <ServerPagination paginator={records} itemLabel="records" />
            </div>
        </AppLayout>
    );
}
