import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import {
    Building2,
    ClipboardList,
    FileText,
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
import PortalStatusTracker from '../../components/public/PortalStatusTracker';
import LegalFooterLinks from '../../components/legal/LegalFooterLinks';
import TurnstileWidget from '../../components/TurnstileWidget';
import FieldLabel from '../../components/ui/FieldLabel';
import PremiumSelect from '../../components/ui/PremiumSelect';
import EmptyState from '../../components/ui/EmptyState';
import { CardHeader } from '../../components/ui/Card';
import { useConfirm } from '../../components/ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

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
    const { t } = usePreferences();
    const [tab, setTab] = useState(trackedReference ? 'track' : 'request');
    const [supplySearch, setSupplySearch] = useState('');
    const isFirstSupplySearch = useRef(true);

    useEffect(() => {
        if (isFirstSupplySearch.current) {
            isFirstSupplySearch.current = false;
            return;
        }
        triggerInlineSync(t('portal.sync_msg'), 320);
    }, [supplySearch, t]);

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
            title: t('portal.confirm_title'),
            message: t('portal.confirm_msg'),
            confirmLabel: t('portal.confirm_btn'),
            tone: 'emerald',
            details: [
                {
                    label: t('portal.confirm_dept'),
                    value: dept ? `${dept.code} — ${dept.name}` : '-',
                },
                { label: t('portal.confirm_requester'), value: form.data.requester_name },
                {
                    label: t('portal.confirm_items'),
                    value: t('portal.confirm_items_val', {
                        lines: basket.length,
                        units: totalUnits,
                    }),
                },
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
                            {t('portal.header_title')}
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">
                            {t('portal.header_desc')}
                        </p>
                    </div>
                </div>

                {submittedReference && (
                    <div className="mb-5 rounded-xl bg-emerald-600 text-white p-4 shadow-xs">
                        <p className="text-xs uppercase tracking-wider font-semibold text-emerald-100">
                            {t('portal.submitted_title')}
                        </p>
                        <p className="text-lg font-mono font-extrabold mt-0.5">
                            {submittedReference}
                        </p>
                        <p className="text-xs text-emerald-50 mt-1">{t('portal.submitted_desc')}</p>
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
                        {t('portal.tab_request')}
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
                        {t('portal.tab_track')}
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
                                title={t('portal.form_title')}
                                tone="emerald"
                                bordered={false}
                            />

                            <div>
                                <FieldLabel icon={Building2} required>
                                    {t('portal.dept_label')}
                                </FieldLabel>
                                <PremiumSelect
                                    required
                                    searchable
                                    value={form.data.department_id}
                                    onChange={(val) => form.setData('department_id', val)}
                                    options={departmentOptions}
                                    placeholder={t('portal.dept_placeholder')}
                                    searchPlaceholder={t('portal.dept_search')}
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
                                    {t('portal.pin_label')}
                                </FieldLabel>
                                <input
                                    type="password"
                                    inputMode="numeric"
                                    minLength={6}
                                    maxLength={6}
                                    pattern="[0-9]{6}"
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
                                    {t('portal.name_label')}
                                </FieldLabel>
                                <input
                                    type="text"
                                    required
                                    minLength={2}
                                    maxLength={150}
                                    value={form.data.requester_name}
                                    onChange={(e) => form.setData('requester_name', e.target.value)}
                                    placeholder={t('portal.name_placeholder')}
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
                                    {t('portal.purpose_label')}
                                </FieldLabel>
                                <textarea
                                    rows={2}
                                    maxLength={500}
                                    value={form.data.purpose}
                                    onChange={(e) => form.setData('purpose', e.target.value)}
                                    placeholder={t('portal.purpose_placeholder')}
                                    className="ss-textarea"
                                />
                            </div>

                            <div className="pt-2 border-t border-slate-100">
                                <p className="text-xs font-semibold text-slate-700 mb-2">
                                    {t('portal.selected_items', { count: basket.length })}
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
                                            title={t('portal.basket_empty_title')}
                                            description={t('portal.basket_empty_desc')}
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
                                {form.processing ? t('portal.submitting') : t('portal.submit_btn')}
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
                    <span>
                        © {new Date().getFullYear()} StockSync. {t('auth.rights')}
                    </span>
                    <LegalFooterLinks />
                </div>
            </footer>
        </div>
    );
}
