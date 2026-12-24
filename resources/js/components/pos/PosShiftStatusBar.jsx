import { AlertTriangle, Banknote, Clock, Lock, Receipt, Wallet } from 'lucide-react';
import { formatCurrency, formatNumber } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PosShiftStatusBar({ activeShift, shiftStats = {}, onEndShift }) {
    const { t } = usePreferences();
    if (!activeShift) return null;

    const completedCount = Number(shiftStats.completed_count || 0);
    const voidedCount = Number(shiftStats.voided_count || 0);
    const pendingVoidsCount = Number(shiftStats.pending_voids_count || 0);

    return (
        <div className="ss-card overflow-hidden mb-5">
            <div className="ss-card-header py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
                        <Clock className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                            {t('pos.shift.active')}
                        </span>
                        <p className="font-mono text-sm font-extrabold text-slate-900 truncate">
                            {activeShift.shift_number}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {pendingVoidsCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-[11px] font-bold">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            {t('pos.shift.pending_voids_badge', { count: pendingVoidsCount })}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={onEndShift}
                        className="ss-btn bg-amber-600 hover:bg-amber-700 text-white shrink-0"
                    >
                        <Lock className="h-3.5 w-3.5" />
                        {t('pos.shift.end_btn')}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-emerald-100">
                <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                            {t('pos.shift.opening_float')}
                        </span>
                        <span className="ss-money text-sm sm:text-base font-bold text-slate-900 mt-0.5 block">
                            {formatCurrency(activeShift.opening_cash)}
                        </span>
                    </div>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                        <Wallet className="h-4 w-4" />
                    </span>
                </div>

                <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 block">
                            {t('pos.shift.expected_drawer')}
                        </span>
                        <span className="ss-money text-sm sm:text-base font-extrabold text-emerald-700 mt-0.5 block">
                            {formatCurrency(activeShift.expected_cash)}
                        </span>
                    </div>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                        <Banknote className="h-4 w-4" />
                    </span>
                </div>

                <div className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                            {t('pos.shift.completed_count')} / {t('pos.shift.voided_count')}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1 font-mono text-xs font-bold">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                {formatNumber(completedCount)}
                            </span>
                            <span className="text-slate-400">/</span>
                            <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${
                                    voidedCount > 0
                                        ? 'bg-rose-100 text-rose-700'
                                        : 'bg-slate-100 text-slate-500'
                                }`}
                            >
                                {formatNumber(voidedCount)}
                            </span>
                        </div>
                    </div>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <Receipt className="h-4 w-4" />
                    </span>
                </div>
            </div>
        </div>
    );
}
