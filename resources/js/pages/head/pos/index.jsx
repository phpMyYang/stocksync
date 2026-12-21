import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Ban, Check, CheckCircle2, Clock, Receipt, X } from 'lucide-react';
import AppLayout from '../../../layouts/AppLayout';
import { ServerPagination } from '../../../components/ui/Pagination';
import { CharCounter } from '../../../components/ui/FieldLabel';
import { useConfirm } from '../../../components/ui/ConfirmationModal';
import ActionButtons from '../../../components/ui/ActionButtons';
import HeadOverridePinForm from '../../../components/pos/HeadOverridePinForm';

export default function HeadPosOversightIndex({
    activeTab = 'shifts',
    shifts = null,
    voidRequests = null,
    recentSales = null,
    hasOverridePin = false,
    stats = {},
}) {
    const [verifyNotes, setVerifyNotes] = useState({});
    const confirm = useConfirm();
    const shiftRows = Array.isArray(shifts) ? shifts : shifts?.data || [];
    const voidRows = Array.isArray(voidRequests) ? voidRequests : voidRequests?.data || [];
    const saleRows = Array.isArray(recentSales) ? recentSales : recentSales?.data || [];

    const switchTab = (tab) => {
        router.get('/head/pos', { tab }, { preserveState: true, replace: true });
    };

    const verifyShift = async (shiftId) => {
        const sh = shiftRows.find((s) => s.id === shiftId);
        const ok = await confirm({
            title: 'Verify Closed Shift Cash Remittance?',
            message: 'Mark this cashier shift remittance as counted and verified.',
            confirmLabel: 'Verify Cash',
            tone: 'emerald',
            details: [
                { label: 'Shift', value: sh?.shift_number || '-' },
                {
                    label: 'Declared Cash',
                    value:
                        sh?.declared_cash !== null
                            ? `₱${Number(sh.declared_cash).toFixed(2)}`
                            : '-',
                },
            ],
        });
        if (!ok) return;
        router.post(
            `/head/pos/shifts/${shiftId}/verify`,
            { notes: verifyNotes[shiftId] || '' },
            { preserveScroll: true }
        );
    };

    const reviewVoid = async (voidId, decision) => {
        const vr = voidRows.find((v) => v.id === voidId);
        const isApprove = decision === 'approve';
        const ok = await confirm({
            title: isApprove ? 'Approve POS Sale Void?' : 'Reject Void Request?',
            message: isApprove
                ? 'Approving immediately voids the receipt, returns stock, and updates shift cash.'
                : 'Rejecting keeps the sale valid and closes this void request.',
            confirmLabel: isApprove ? 'Approve Void' : 'Reject Request',
            tone: isApprove ? 'rose' : 'amber',
            details: [
                { label: 'Receipt #', value: vr?.sale?.receipt_number || '-' },
                { label: 'Amount', value: `₱${Number(vr?.sale?.total_amount || 0).toFixed(2)}` },
            ],
        });
        if (!ok) return;
        router.post(
            `/head/pos/void-requests/${voidId}/review`,
            { decision },
            { preserveScroll: true }
        );
    };

    return (
        <AppLayout title="POS Oversight, Void Approvals & Cash Remittance">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div className="rounded-xl bg-white border border-emerald-100 p-4">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                        Today&rsquo;s POS Revenue
                    </p>
                    <p className="text-2xl font-bold font-mono text-emerald-700 mt-1">
                        ₱{Number(stats.today_revenue || 0).toFixed(2)}
                    </p>
                </div>
                <div className="rounded-xl bg-white border border-amber-200 p-4">
                    <p className="text-xs font-semibold uppercase text-amber-600">
                        Pending Void Requests
                    </p>
                    <p className="text-2xl font-bold font-mono text-amber-700 mt-1">
                        {stats.pending_voids || 0}
                    </p>
                </div>
                <div className="rounded-xl bg-white border border-blue-200 p-4">
                    <p className="text-xs font-semibold uppercase text-blue-600">
                        Unverified Closed Shifts
                    </p>
                    <p className="text-2xl font-bold font-mono text-blue-700 mt-1">
                        {stats.unverified_shifts || 0}
                    </p>
                </div>
            </div>

            <HeadOverridePinForm hasOverridePin={hasOverridePin} />

            <div className="flex flex-wrap gap-2 mb-4">
                {[
                    { id: 'shifts', label: 'Shift Remittances', icon: Clock },
                    {
                        id: 'voids',
                        label: `Void Requests (${stats.pending_voids || 0})`,
                        icon: Ban,
                    },
                    { id: 'sales', label: 'Recent POS Sales', icon: Receipt },
                ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => switchTab(tab.id)}
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                                activeTab === tab.id
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-white border border-emerald-100 text-slate-700'
                            }`}
                        >
                            <Icon className="h-3.5 w-3.5" />
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 overflow-hidden">
                <div className="p-5 overflow-x-auto">
                    {activeTab === 'shifts' && (
                        <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Shift / Cashier</th>
                                    <th className="py-2 px-3 text-right">Expected</th>
                                    <th className="py-2 px-3 text-right">Declared</th>
                                    <th className="py-2 px-3 text-right">Variance</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 pl-3 text-right">Remittance Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shiftRows.map((sh) => (
                                    <tr key={sh.id} className="border-t border-slate-100 align-top">
                                        <td className="py-3 pr-3">
                                            <div className="font-mono font-semibold text-slate-900">
                                                {sh.shift_number}
                                            </div>
                                            <div className="text-slate-600">
                                                {sh.user?.name} · {sh.sales_count} sales
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 text-right font-mono">
                                            ₱{Number(sh.expected_cash).toFixed(2)}
                                        </td>
                                        <td className="py-3 px-3 text-right font-mono">
                                            {sh.declared_cash !== null
                                                ? `₱${Number(sh.declared_cash).toFixed(2)}`
                                                : '-'}
                                        </td>
                                        <td className="py-3 px-3 text-right font-mono font-bold">
                                            {sh.variance !== null ? (
                                                <span
                                                    className={
                                                        Number(sh.variance) < 0
                                                            ? 'text-rose-700'
                                                            : Number(sh.variance) > 0
                                                              ? 'text-blue-700'
                                                              : 'text-emerald-700'
                                                    }
                                                >
                                                    ₱{Number(sh.variance).toFixed(2)}
                                                </span>
                                            ) : (
                                                '-'
                                            )}
                                        </td>
                                        <td className="py-3 px-3 uppercase font-semibold">
                                            {sh.status}
                                        </td>
                                        <td className="py-3 pl-3 text-right">
                                            {sh.status === 'closed' ? (
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <CharCounter
                                                        value={verifyNotes[sh.id] || ''}
                                                        maxLength={300}
                                                    />
                                                    <input
                                                        type="text"
                                                        maxLength={300}
                                                        placeholder="Verify note..."
                                                        value={verifyNotes[sh.id] || ''}
                                                        onChange={(e) =>
                                                            setVerifyNotes((prev) => ({
                                                                ...prev,
                                                                [sh.id]: e.target.value,
                                                            }))
                                                        }
                                                        className="ss-input-sm w-40"
                                                    />
                                                    <ActionButtons
                                                        actions={[
                                                            {
                                                                key: 'verify',
                                                                label: 'Verify Cash Remittance',
                                                                icon: CheckCircle2,
                                                                tone: 'solidEmerald',
                                                                onClick: () => verifyShift(sh.id),
                                                            },
                                                        ]}
                                                    />
                                                </div>
                                            ) : (
                                                <span className="text-[11px] text-slate-400">
                                                    {sh.verifier
                                                        ? `Verified by ${sh.verifier.name}`
                                                        : 'Open'}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {shiftRows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No POS shifts recorded yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {activeTab === 'voids' && (
                        <table className="w-full text-left border-collapse min-w-[700px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Receipt #</th>
                                    <th className="py-2 px-3">Requester</th>
                                    <th className="py-2 px-3">Reason</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 pl-3 text-right">Decision</th>
                                </tr>
                            </thead>
                            <tbody>
                                {voidRows.map((vr) => (
                                    <tr key={vr.id} className="border-t border-slate-100">
                                        <td className="py-3 pr-3">
                                            <div className="font-mono font-semibold text-slate-900">
                                                {vr.sale?.receipt_number}
                                            </div>
                                            <div className="font-mono text-[11px] text-slate-500">
                                                ₱{Number(vr.sale?.total_amount || 0).toFixed(2)}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">{vr.requester?.name}</td>
                                        <td className="py-3 px-3 text-slate-700">{vr.reason}</td>
                                        <td className="py-3 px-3 uppercase font-semibold">
                                            {vr.status}
                                        </td>
                                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                                            {vr.status === 'pending' ? (
                                                <ActionButtons
                                                    actions={[
                                                        {
                                                            key: 'approve',
                                                            label: 'Approve Void',
                                                            icon: Check,
                                                            tone: 'solidRose',
                                                            onClick: () =>
                                                                reviewVoid(vr.id, 'approve'),
                                                        },
                                                        {
                                                            key: 'reject',
                                                            label: 'Reject Void Request',
                                                            icon: X,
                                                            tone: 'default',
                                                            onClick: () =>
                                                                reviewVoid(vr.id, 'reject'),
                                                        },
                                                    ]}
                                                />
                                            ) : (
                                                <span className="text-[11px] text-slate-400">
                                                    By {vr.approver?.name || '-'}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {voidRows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No void requests recorded.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}

                    {activeTab === 'sales' && (
                        <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 uppercase text-slate-500">
                                    <th className="py-2 pr-3">Receipt #</th>
                                    <th className="py-2 px-3">Date</th>
                                    <th className="py-2 px-3">Cashier / Shift</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 pl-3 text-right">Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {saleRows.map((sale) => (
                                    <tr key={sale.id} className="border-t border-slate-100">
                                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">
                                            {sale.receipt_number}
                                        </td>
                                        <td className="py-2.5 px-3 text-slate-500">
                                            {String(sale.created_at).replace('T', ' ').slice(0, 19)}
                                        </td>
                                        <td className="py-2.5 px-3">
                                            <div>{sale.cashier?.name}</div>
                                            <div className="font-mono text-[11px] text-slate-400">
                                                {sale.shift?.shift_number}
                                            </div>
                                        </td>
                                        <td className="py-2.5 px-3 uppercase font-semibold">
                                            {sale.status}
                                        </td>
                                        <td className="py-2.5 pl-3 text-right font-mono font-bold">
                                            ₱{Number(sale.total_amount).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                                {saleRows.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-slate-500"
                                        >
                                            No POS sales recorded yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>

                {activeTab === 'shifts' && (
                    <ServerPagination
                        paginator={shifts}
                        pageName="shifts_page"
                        perPageParam="shifts_per_page"
                        itemLabel="shifts"
                    />
                )}
                {activeTab === 'voids' && (
                    <ServerPagination
                        paginator={voidRequests}
                        pageName="voids_page"
                        perPageParam="voids_per_page"
                        itemLabel="void requests"
                    />
                )}
                {activeTab === 'sales' && (
                    <ServerPagination
                        paginator={recentSales}
                        pageName="sales_page"
                        perPageParam="sales_per_page"
                        itemLabel="sales"
                    />
                )}
            </div>
        </AppLayout>
    );
}
