import { TrendingUp } from 'lucide-react';
import { CardHeader } from '../ui/Card';
import { formatCompactCurrency, formatCurrency } from '../../lib/format';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function SalesTrendChart({ data = [] }) {
    const { t } = usePreferences();
    const maxVal = Math.max(1, ...data.map((d) => Number(d.revenue || 0)));
    const totalWeek = data.reduce((sum, d) => sum + Number(d.revenue || 0), 0);

    return (
        <div className="ss-card overflow-hidden">
            <CardHeader
                icon={TrendingUp}
                title={t('head.chart.title')}
                subtitle={t('head.chart.sub')}
                tone="emerald"
                action={
                    <span
                        title={t('head.chart.total_tooltip', { amount: formatCurrency(totalWeek) })}
                        className="text-xs ss-money font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/70 max-w-full truncate"
                    >
                        {t('head.chart.total_7d', { amount: formatCompactCurrency(totalWeek) })}
                    </span>
                }
            />
            <div className="ss-card-body">
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2 items-end h-44 pt-2">
                    {data.map((point) => {
                        const revenue = Number(point.revenue || 0);
                        const pct =
                            revenue > 0 ? Math.max(10, Math.round((revenue / maxVal) * 100)) : 5;
                        const shortLabel =
                            revenue > 0
                                ? formatCompactCurrency(revenue, { threshold: 10_000 }).replace(
                                      /\.00$/,
                                      ''
                                  )
                                : '₱0';

                        return (
                            <div
                                key={point.date}
                                className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                            >
                                <span
                                    title={`${point.date}: ${formatCurrency(revenue)}`}
                                    className="text-[10px] font-mono tabular-nums text-slate-500 truncate max-w-full"
                                >
                                    {shortLabel}
                                </span>
                                <div className="w-full flex-1 flex items-end justify-center">
                                    <div
                                        title={t('head.chart.bar_tooltip', {
                                            date: point.date,
                                            amount: formatCurrency(revenue),
                                            count: point.count,
                                        })}
                                        className={`w-full max-w-[38px] rounded-t-lg transition-all ${
                                            revenue > 0
                                                ? 'bg-gradient-to-t from-emerald-600 to-emerald-400 hover:from-emerald-700 hover:to-emerald-500 shadow-xs'
                                                : 'bg-slate-200/80'
                                        }`}
                                        style={{ height: `${pct}%` }}
                                    />
                                </div>
                                <span className="text-[10px] font-semibold text-slate-500 truncate max-w-full">
                                    {point.date}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
