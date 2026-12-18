export default function SalesTrendChart({ data = [] }) {
    const maxVal = Math.max(1, ...data.map((d) => Number(d.revenue || 0)));

    return (
        <div className="rounded-xl bg-white border border-emerald-100 p-5">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h2 className="text-base font-bold text-slate-900">7-Day POS Sales Trend</h2>
                    <p className="text-xs text-slate-500">
                        Completed school supplies checkout revenue
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
                {data.map((point) => {
                    const revenue = Number(point.revenue || 0);
                    const pct = revenue > 0 ? Math.max(8, Math.round((revenue / maxVal) * 100)) : 4;

                    return (
                        <div
                            key={point.date}
                            className="flex flex-col items-center justify-end h-full gap-1.5"
                        >
                            <span className="text-[10px] font-mono text-slate-500 truncate max-w-full">
                                {revenue > 0 ? `₱${revenue.toFixed(0)}` : '₱0'}
                            </span>
                            <div className="w-full flex-1 flex items-end justify-center">
                                <div
                                    title={`${point.date}: ₱${revenue.toFixed(2)} (${point.count} sales)`}
                                    className={`w-full max-w-[36px] rounded-t-md transition-all ${
                                        revenue > 0
                                            ? 'bg-emerald-500 hover:bg-emerald-600'
                                            : 'bg-slate-200'
                                    }`}
                                    style={{ height: `${pct}%` }}
                                />
                            </div>
                            <span className="text-[10px] font-medium text-slate-500">
                                {point.date}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
