import { AlertTriangle, Lock } from 'lucide-react';
import { formatCurrency, formatNumber } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PosShiftStatusBar({ activeShift, shiftStats = {}, onEndShift }) {
    const { t } = usePreferences();
    if (!activeShift) return null;

    const completedCount = Number(shiftStats.completed_count || 0);
    const voidedCount = Number(shiftStats.voided_count || 0);
    const pendingVoidsCount = Number(shiftStats.pending_voids_count || 0);

    return (
        <div className="ss-card p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs min-w-0">
                <div className="min-w-0">
                    <span className="text-slate-400 uppercase font-semibold block">
                        {t('pos.shift.active')}
                    </span>
                    <span
                        title={activeShift.shift_number}
                        className="font-mono font-bold text-slate-900 truncate block max-w-[180px]"
                    >
                        {activeShift.shift_number}
                    </span>
                </div>
                <div className="min-w-0">
                    <span className="text-slate-400 uppercase font-semibold block">
                        {t('pos.shift.opening_float')}
                    </span>
                    <span className="ss-money font-semibold text-slate-700">
                        {formatCurrency(activeShift.opening_cash)}
                    </span>
                </div>
                <div className="min-w-0">
                    <span className="text-slate-400 uppercase font-semibold block">
                        {t('pos.shift.expected_drawer')}
                    </span>
                    <span className="ss-money font-bold text-emerald-700">
                        {formatCurrency(activeShift.expected_cash)}
                    </span>
                </div>
                <div className="min-w-0">
                    <span className="text-slate-400 uppercase font-semibold block">
                        {t('pos.shift.completed_count')} / {t('pos.shift.voided_count')}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5 font-mono font-bold">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            {formatNumber(completedCount)}
                        </span>
                        <span className="text-slate-300">/</span>
                        <span
                            className={`px-2 py-0.5 rounded-full ${
                                voidedCount > 0
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-slate-100 text-slate-500'
                            }`}
                        >
                            {formatNumber(voidedCount)}
                        </span>
                    </div>
                </div>
                {pendingVoidsCount > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-800 px-2.5 py-1 text-[11px] font-bold">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        {t('pos.shift.pending_voids_badge', { count: pendingVoidsCount })}
                    </span>
                )}
            </div>

            <button
                type="button"
                onClick={onEndShift}
                className="ss-btn bg-amber-600 hover:bg-amber-700 text-white shrink-0"
            >
                <Lock className="h-3.5 w-3.5" />
                {t('pos.shift.end_btn')}
            </button>
        </div>
    );
}
