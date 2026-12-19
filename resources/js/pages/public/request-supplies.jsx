import { useMemo, useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import FlashToaster from '../../components/FlashToaster';
import LegalFooterLinks from '../../components/legal/LegalFooterLinks';
import TurnstileWidget from '../../components/TurnstileWidget';

const STATUS_BADGE = {
    pending: 'bg-amber-100 text-amber-800',
    approved: 'bg-blue-100 text-blue-800',
    partially_approved: 'bg-indigo-100 text-indigo-800',
    ready_for_pickup: 'bg-emerald-100 text-emerald-800',
    released: 'bg-slate-200 text-slate-700',
    rejected: 'bg-rose-100 text-rose-700',
};

export default function DepartmentPortal({
    schoolName = 'StockSync Academy',
    departments = [],
    supplies = [],
    turnstileEnabled = true,
    submittedReference = null,
    trackedReference = '',
    trackedRequisition = null,
}) {
    const [tab, setTab] = useState(trackedReference ? 'track' : 'request');
    const [supplySearch, setSupplySearch] = useState('');
    const [trackInput, setTrackInput] = useState(trackedReference || '');
    const [basket, setBasket] = useState([]);

    const form = useForm({
        department_id: departments[0]?.id || '',
        access_pin: '',
        requester_name: '',
        purpose: '',
        items: [],
        cf_turnstile_response: '',
    });

    const filteredSupplies = useMemo(() => {
        const q = supplySearch.trim().toLowerCase();
        if (!q) return supplies;
        return supplies.filter(
            (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
        );
    }, [supplies, supplySearch]);

    const addSupply = (item) => {
        setBasket((prev) => {
            const exists = prev.find((b) => b.id === item.id);
            if (exists) {
                return prev.map((b) => (b.id === item.id ? { ...b, quantity: b.quantity + 1 } : b));
            }
            return [...prev, { ...item, quantity: 1 }];
        });
    };

    const adjustQty = (id, delta) => {
        setBasket((prev) =>
            prev
                .map((b) => (b.id === id ? { ...b, quantity: b.quantity + delta } : b))
                .filter((b) => b.quantity > 0)
        );
    };

    const submitRequest = (e) => {
        e.preventDefault();
        if (basket.length === 0) return;

        form.transform((data) => ({
            ...data,
            items: basket.map((b) => ({ product_id: b.id, quantity: b.quantity })),
        }));

        form.post('/request-supplies', {
            preserveScroll: true,
            onSuccess: () => {
                setBasket([]);
                form.reset('access_pin', 'requester_name', 'purpose', 'cf_turnstile_response');
                setTab('track');
            },
        });
    };

    const lookupStatus = (e) => {
        e.preventDefault();
        if (!trackInput.trim()) return;
        router.get(
            '/request-supplies',
            { ref: trackInput.trim().toUpperCase() },
            { preserveState: true, replace: true }
        );
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#f4faf5] text-slate-900">
            <FlashToaster />

            <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-emerald-100">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 font-extrabold text-xs">
                            SS
                        </span>
                        <div>
                            <p className="font-bold text-sm sm:text-base leading-tight text-slate-900">
                                {schoolName}
                            </p>
                            <p className="text-[11px] text-emerald-700 font-medium">
                                Department Supply Request Portal
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/login"
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                        Staff / Admin Login
                    </Link>
                </div>
            </header>

            <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
                {submittedReference && (
                    <div className="mb-5 rounded-xl bg-emerald-600 text-white p-4 shadow-xs">
                        <p className="text-xs uppercase tracking-wider font-semibold text-emerald-100">
                            Requisition Submitted Successfully
                        </p>
                        <p className="text-lg font-mono font-extrabold mt-0.5">
                            {submittedReference}
                        </p>
                        <p className="text-xs text-emerald-50 mt-1">
                            Save this Reference Number to track approval status and present it
                            during supply pickup.
                        </p>
                    </div>
                )}

                <div className="flex flex-wrap gap-2 mb-5">
                    <button
                        type="button"
                        onClick={() => setTab('request')}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                            tab === 'request'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-emerald-100 text-slate-700'
                        }`}
                    >
                        Request Office Supplies
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('track')}
                        className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                            tab === 'track'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-emerald-100 text-slate-700'
                        }`}
                    >
                        Track Request Status
                    </button>
                </div>

                {tab === 'request' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-4">
                            <div className="rounded-xl bg-white border border-emerald-100 p-4">
                                <input
                                    type="text"
                                    value={supplySearch}
                                    onChange={(e) => setSupplySearch(e.target.value)}
                                    placeholder="Search available office supplies..."
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {filteredSupplies.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-xl bg-white border border-emerald-100 p-4 flex items-center justify-between gap-3"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold text-sm text-slate-900 truncate">
                                                {item.name}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {item.category} · {item.unit_of_measure}
                                            </p>
                                            <span
                                                className={`inline-block mt-1.5 text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                                    item.availability === 'available'
                                                        ? 'bg-emerald-100 text-emerald-800'
                                                        : item.availability === 'limited'
                                                          ? 'bg-amber-100 text-amber-800'
                                                          : 'bg-rose-100 text-rose-700'
                                                }`}
                                            >
                                                {item.availability.replaceAll('_', ' ')}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={item.availability === 'out_of_stock'}
                                            onClick={() => addSupply(item)}
                                            className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold px-3 py-1.5 shrink-0 cursor-pointer"
                                        >
                                            + Add
                                        </button>
                                    </div>
                                ))}
                                {filteredSupplies.length === 0 && (
                                    <div className="col-span-full rounded-xl bg-white border border-emerald-100 p-8 text-center text-sm text-slate-500">
                                        No office supplies found.
                                    </div>
                                )}
                            </div>
                        </div>

                        <form
                            onSubmit={submitRequest}
                            className="rounded-xl bg-white border border-emerald-100 p-5 h-fit space-y-3.5"
                        >
                            <h2 className="text-base font-bold text-slate-900">
                                Department Request Form
                            </h2>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Department
                                </label>
                                <select
                                    required
                                    value={form.data.department_id}
                                    onChange={(e) => form.setData('department_id', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                                >
                                    {departments.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            {d.code} — {d.name}
                                        </option>
                                    ))}
                                </select>
                                {form.errors.department_id && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.department_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Department Access PIN (6 Digits)
                                </label>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={6}
                                    required
                                    value={form.data.access_pin}
                                    onChange={(e) => form.setData('access_pin', e.target.value)}
                                    placeholder="••••••"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono tracking-widest"
                                />
                                {form.errors.access_pin && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.access_pin}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Your Full Name
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.data.requester_name}
                                    onChange={(e) => form.setData('requester_name', e.target.value)}
                                    placeholder="e.g., Maria Santos"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                                />
                                {form.errors.requester_name && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.requester_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Purpose / Notes (Optional)
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.data.purpose}
                                    onChange={(e) => form.setData('purpose', e.target.value)}
                                    placeholder="e.g., Quarterly examination printing"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                                />
                            </div>

                            <div className="pt-2 border-t border-slate-100">
                                <p className="text-xs font-semibold text-slate-700 mb-2">
                                    Selected Items ({basket.length})
                                </p>
                                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                                    {basket.map((b) => (
                                        <div
                                            key={b.id}
                                            className="py-2 flex items-center justify-between gap-2 text-xs"
                                        >
                                            <span className="truncate font-medium text-slate-800">
                                                {b.name}
                                            </span>
                                            <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => adjustQty(b.id, -1)}
                                                    className="h-6 w-6 rounded border border-slate-300 font-bold cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <span className="w-6 text-center font-mono">
                                                    {b.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => adjustQty(b.id, 1)}
                                                    className="h-6 w-6 rounded border border-slate-300 font-bold cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {basket.length === 0 && (
                                        <p className="py-4 text-center text-xs text-slate-400">
                                            Tap &ldquo;+ Add&rdquo; on items from the list.
                                        </p>
                                    )}
                                </div>
                                {form.errors.items && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.items}
                                    </p>
                                )}
                            </div>

                            {turnstileEnabled && (
                                <>
                                    <TurnstileWidget
                                        onVerify={(token) =>
                                            form.setData('cf_turnstile_response', token)
                                        }
                                    />
                                    {form.errors.cf_turnstile_response && (
                                        <p className="text-xs text-rose-600">
                                            {form.errors.cf_turnstile_response}
                                        </p>
                                    )}
                                </>
                            )}

                            <button
                                type="submit"
                                disabled={
                                    form.processing ||
                                    basket.length === 0 ||
                                    departments.length === 0
                                }
                                className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-2.5 text-xs cursor-pointer"
                            >
                                {form.processing
                                    ? 'Submitting Request...'
                                    : 'Submit Supply Request'}
                            </button>
                        </form>
                    </div>
                ) : (
                    <div className="max-w-2xl mx-auto space-y-5">
                        <form
                            onSubmit={lookupStatus}
                            className="rounded-xl bg-white border border-emerald-100 p-5 flex flex-wrap gap-2"
                        >
                            <input
                                type="text"
                                required
                                value={trackInput}
                                onChange={(e) => setTrackInput(e.target.value)}
                                placeholder="Enter Reference Number (e.g., REQ-20261218-XXXXXX)"
                                className="flex-1 min-w-[220px] rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono uppercase"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                            >
                                Track Status
                            </button>
                        </form>

                        {trackedReference && !trackedRequisition && (
                            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-700">
                                No requisition found with reference{' '}
                                <strong className="font-mono">{trackedReference}</strong>.
                            </div>
                        )}

                        {trackedRequisition && (
                            <div className="rounded-xl bg-white border border-emerald-100 p-5 space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                    <div>
                                        <p className="font-mono text-base font-extrabold text-slate-900">
                                            {trackedRequisition.reference_number}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {trackedRequisition.department} · Requested by{' '}
                                            {trackedRequisition.requester_name}
                                        </p>
                                    </div>
                                    <span
                                        className={`uppercase text-xs font-bold px-3 py-1 rounded-full ${
                                            STATUS_BADGE[trackedRequisition.status] ||
                                            'bg-slate-100 text-slate-700'
                                        }`}
                                    >
                                        {String(trackedRequisition.status).replaceAll('_', ' ')}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-slate-600">
                                    <div>
                                        Submitted: <strong>{trackedRequisition.created_at}</strong>
                                    </div>
                                    <div>
                                        Reviewed:{' '}
                                        <strong>
                                            {trackedRequisition.reviewed_at || 'Pending'}
                                        </strong>
                                    </div>
                                    <div>
                                        Released:{' '}
                                        <strong>{trackedRequisition.released_at || '-'}</strong>
                                    </div>
                                </div>

                                {trackedRequisition.review_remarks && (
                                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                                        <strong>Head Remarks:</strong>{' '}
                                        {trackedRequisition.review_remarks}
                                    </div>
                                )}

                                <table className="w-full text-xs border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-200 uppercase text-slate-500">
                                            <th className="py-1.5 text-left">Supply Item</th>
                                            <th className="py-1.5 text-right">Requested</th>
                                            <th className="py-1.5 text-right">Approved</th>
                                            <th className="py-1.5 text-right">Released</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {trackedRequisition.items.map((item) => (
                                            <tr key={item.id} className="border-b border-slate-100">
                                                <td className="py-2 font-medium text-slate-900">
                                                    {item.name} ({item.unit})
                                                </td>
                                                <td className="py-2 text-right font-mono">
                                                    {item.requested_qty}
                                                </td>
                                                <td className="py-2 text-right font-mono">
                                                    {item.approved_qty ?? '-'}
                                                </td>
                                                <td className="py-2 text-right font-mono font-bold text-emerald-700">
                                                    {item.released_qty}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </main>

            <footer className="border-t border-emerald-100 bg-white py-4 text-center text-xs text-slate-500">
                <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                    <span>© {new Date().getFullYear()} StockSync. All rights reserved.</span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
