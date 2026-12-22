import { Lock } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function PosShiftStatusBar({ activeShift, onEndShift }) {
    const { t } = usePreferences();
    if (!activeShift) return null;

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
