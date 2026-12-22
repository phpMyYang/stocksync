import { useEffect, useMemo, useRef, useState } from 'react';
import PortalStatusTracker from '../../components/public/PortalStatusTracker';
import EmptyState from '../../components/ui/EmptyState';
import { router, useForm } from '@inertiajs/react';
import {
    Building2,
    ClipboardList,
    FileText,
    Hash,
    KeyRound,
    Search,
    Send,
    ShoppingBasket,
    User,
} from 'lucide-react';
import FlashToaster from '../../components/FlashToaster';
import { triggerInlineSync } from '../../hooks/use-navigation-loading';
import PortalNavbar from '../../components/public/PortalNavbar';
import PortalSupplyCatalog from '../../components/public/PortalSupplyCatalog';
import LegalFooterLinks from '../../components/legal/LegalFooterLinks';
import TurnstileWidget from '../../components/TurnstileWidget';
import FieldLabel from '../../components/ui/FieldLabel';
import { CardHeader } from '../../components/ui/Card';
import PremiumSelect from '../../components/ui/PremiumSelect';
import { useConfirm } from '../../components/ui/ConfirmationModal';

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
    const isFirstSupplySearch = useRef(true);

    useEffect(() => {
        if (isFirstSupplySearch.current) {
            isFirstSupplySearch.current = false;
            return;
        }
        triggerInlineSync('Syncing inventory data...', 320);
    }, [supplySearch]);
    const [trackInput, setTrackInput] = useState(trackedReference || '');
    const [basket, setBasket] = useState([]);
    const confirm = useConfirm();

    const form = useForm({
        department_id: '',
        access_pin: '',
        requester_name: '',
        purpose: '',
        items: [],
        cf_turnstile_response: '',
    });

    const departmentOptions = useMemo(
        () =>
            departments.map((d) => ({
                value: d.id,
                label: d.name,
                badge: d.code,
                keywords: d.code,
            })),
        [departments]
    );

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

    const submitRequest = async (e) => {
        e.preventDefault();
        if (basket.length === 0) return;

        const dept = departments.find((d) => String(d.id) === String(form.data.department_id));
        const totalUnits = basket.reduce((sum, b) => sum + Number(b.quantity || 0), 0);
        const ok = await confirm({
            title: 'Submit Department Supply Request?',
            message: 'Your request will be sent to the Operations Head approval queue.',
            confirmLabel: 'Submit Request',
            tone: 'emerald',
            details: [
                { label: 'Department', value: dept ? `${dept.code} — ${dept.name}` : '-' },
                { label: 'Requester', value: form.data.requester_name },
                { label: 'Items', value: `${basket.length} line(s) · ${totalUnits} total qty` },
            ],
        });
        if (!ok) return;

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

            <PortalNavbar schoolName={schoolName} />

            <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6">
                <div className="mb-5 flex items-start gap-3.5 rounded-2xl bg-white/90 border border-emerald-100/90 px-4 sm:px-5 py-4 shadow-2xs">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-sm shadow-emerald-600/20">
                        <ClipboardList className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                        <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight">
                            Department Office Supply Portal
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                            Browse available office supplies, submit PIN-verified department
                            requests, or track approval and pickup status.
                        </p>
                    </div>
                </div>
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
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                            tab === 'request'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-emerald-100 text-slate-700'
                        }`}
                    >
                        <ClipboardList className="h-3.5 w-3.5" />
                        Request Office Supplies
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('track')}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                            tab === 'track'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-emerald-100 text-slate-700'
                        }`}
                    >
                        <Search className="h-3.5 w-3.5" />
                        Track Request Status
                    </button>
                </div>

                {tab === 'request' ? (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <PortalSupplyCatalog
                            supplies={filteredSupplies}
                            supplySearch={supplySearch}
                            onSearchChange={setSupplySearch}
                            onAddSupply={addSupply}
                        />

                        <form onSubmit={submitRequest} className="ss-card p-5 h-fit space-y-4">
                            <CardHeader
                                icon={ClipboardList}
                                title="Department Request Form"
                                tone="emerald"
                                compact
                                bordered={false}
                            />

                            <div>
                                <FieldLabel icon={Building2} required>
                                    Department
                                </FieldLabel>
                                <PremiumSelect
                                    required
                                    searchable
                                    value={form.data.department_id}
                                    onChange={(val) => form.setData('department_id', val)}
                                    options={departmentOptions}
                                    placeholder="Select your department..."
                                    searchPlaceholder="Search department or code..."
                                />
                                {form.errors.department_id && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.department_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel
                                    icon={KeyRound}
                                    required
                                    value={form.data.access_pin}
                                    maxLength={6}
                                >
                                    Department Access PIN (6 Digits)
                                </FieldLabel>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={6}
                                    required
                                    value={form.data.access_pin}
                                    onChange={(e) => form.setData('access_pin', e.target.value)}
                                    placeholder="••••••"
                                    className="ss-input font-mono tracking-widest"
                                />
                                {form.errors.access_pin && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.access_pin}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel
                                    icon={User}
                                    required
                                    value={form.data.requester_name}
                                    maxLength={150}
                                >
                                    Your Full Name
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    maxLength={150}
                                    value={form.data.requester_name}
                                    onChange={(e) => form.setData('requester_name', e.target.value)}
                                    placeholder="e.g., Maria Santos"
                                    className="ss-input"
                                />
                                {form.errors.requester_name && (
                                    <p className="text-xs text-rose-600 mt-1">
                                        {form.errors.requester_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <FieldLabel
                                    icon={FileText}
                                    value={form.data.purpose}
                                    maxLength={500}
                                >
                                    Purpose / Notes
                                </FieldLabel>
                                <textarea
                                    rows={2}
                                    maxLength={500}
                                    value={form.data.purpose}
                                    onChange={(e) => form.setData('purpose', e.target.value)}
                                    placeholder="e.g., Quarterly examination printing"
                                    className="ss-textarea"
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
                                                    className="h-6 w-6 rounded-lg border border-slate-200 hover:bg-slate-50 font-bold cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <span className="w-6 text-center font-mono">
                                                    {b.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => adjustQty(b.id, 1)}
                                                    className="h-6 w-6 rounded-lg border border-slate-200 hover:bg-slate-50 font-bold cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                    {basket.length === 0 && (
                                        <EmptyState
                                            icon={ShoppingBasket}
                                            tone="slate"
                                            compact
                                            title="Your request basket is empty"
                                            description="Tap + Add on office supplies from the catalog to build your requisition."
                                        />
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
                                disabled={form.processing || !basket.length || !departments.length}
                                className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <Send className="h-3.5 w-3.5" />
                                {form.processing
                                    ? 'Submitting Request...'
                                    : 'Submit Supply Request'}
                            </button>
                        </form>
                    </div>
                ) : (
                    <PortalStatusTracker
                        trackInput={trackInput}
                        onTrackInputChange={setTrackInput}
                        onLookup={lookupStatus}
                        onClearReference={() => {
                            setTrackInput('');
                            router.get(
                                '/request-supplies',
                                {},
                                { preserveState: true, replace: true }
                            );
                        }}
                        onSwitchToRequest={() => setTab('request')}
                        trackedReference={trackedReference}
                        trackedRequisition={trackedRequisition}
                        statusBadgeMap={STATUS_BADGE}
                    />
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
