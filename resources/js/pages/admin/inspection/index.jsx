import { router } from '@inertiajs/react';
import { ClipboardList, Gift, Package, ShoppingCart } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';

const TABS = [
    { id: 'inventory', label: 'Inventory Catalog', icon: Package },
    { id: 'pos', label: 'POS Sales', icon: ShoppingCart },
    { id: 'requisitions', label: 'Dept Requisitions', icon: ClipboardList },
    { id: 'free_supplies', label: 'Free Supply Campaigns', icon: Gift },
];

export default function SupportInspectionIndex({ activeTab = 'inventory', records = null }) {
    const rows = Array.isArray(records) ? records : records?.data || [];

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

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    {rows.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">
                            No operational records found in this module yet.
                        </p>
                    ) : activeTab === 'inventory' ? (
                        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">SKU</th>
                                    <th className="py-2 px-3">Product</th>
                                    <th className="py-2 px-3">Category</th>
                                    <th className="py-2 px-3">Type</th>
                                    <th className="py-2 pl-3 text-right">Stock / Min</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((item) => (
                                    <tr key={item.id} className="border-t border-slate-100">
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
                    ) : activeTab === 'pos' ? (
                        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Receipt #</th>
                                    <th className="py-2 px-3">Shift</th>
                                    <th className="py-2 px-3">Cashier</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 pl-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((sale) => (
                                    <tr key={sale.id} className="border-t border-slate-100">
                                        <td className="py-2.5 pr-3 font-mono">
                                            {sale.receipt_number}
                                        </td>
                                        <td className="py-2.5 px-3 font-mono">
                                            {sale.shift?.shift_number || '-'}
                                        </td>
                                        <td className="py-2.5 px-3">{sale.cashier?.name || '-'}</td>
                                        <td className="py-2.5 px-3 uppercase">{sale.status}</td>
                                        <td className="py-2.5 pl-3 text-right font-semibold">
                                            {sale.total_amount}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : activeTab === 'requisitions' ? (
                        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Reference #</th>
                                    <th className="py-2 px-3">Department</th>
                                    <th className="py-2 px-3">Requester</th>
                                    <th className="py-2 pl-3">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((req) => (
                                    <tr key={req.id} className="border-t border-slate-100">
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
                    ) : (
                        <table className="w-full text-left border-collapse min-w-[640px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Campaign</th>
                                    <th className="py-2 px-3">School Year</th>
                                    <th className="py-2 px-3">Target Grade</th>
                                    <th className="py-2 pl-3 text-right">Claims</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((c) => (
                                    <tr key={c.id} className="border-t border-slate-100">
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
                    )}
                </div>
                <ServerPagination paginator={records} itemLabel="records" />
            </div>
        </AppLayout>
    );
}
