import { Boxes, Package, RefreshCw, ScanBarcode } from 'lucide-react';

export function InventoryProcessLoader({
    title = 'Processing Inventory',
    subtitle = 'Syncing stock records securely with StockSync...',
    isBoot = false,
}) {
    return (
        <div
            role="status"
            aria-live="assertive"
            aria-busy="true"
            className={`fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden ${
                isBoot ? 'bg-[#f4faf5]' : 'bg-slate-900/45 backdrop-blur-xs'
            }`}
        >
            <div className="w-full max-w-sm rounded-2xl bg-white border border-emerald-200 shadow-2xl p-6 text-center space-y-4">
                <div className="relative mx-auto h-20 w-20 flex items-center justify-center">
                    <span className="absolute inset-0 rounded-2xl bg-emerald-100/70 animate-ping opacity-40" />
                    <span className="relative inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 text-emerald-700 shadow-xs overflow-hidden">
                        {isBoot ? (
                            <Boxes className="h-8 w-8 text-emerald-700" />
                        ) : (
                            <Package className="h-8 w-8 text-emerald-700" />
                        )}
                        <span className="inventory-scan-line absolute inset-x-2 h-0.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
                    </span>
                    <span className="absolute -bottom-1 -right-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm border-2 border-white">
                        {isBoot ? (
                            <ScanBarcode className="h-3.5 w-3.5" />
                        ) : (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        )}
                    </span>
                </div>

                <div className="space-y-1">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-emerald-600">
                        StockSync Inventory Engine
                    </p>
                    <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
                    <p className="text-xs text-slate-500 leading-relaxed">{subtitle}</p>
                </div>

                <div className="w-full h-1.5 rounded-full bg-emerald-100 overflow-hidden">
                    <div className="inventory-progress-bar h-full w-2/5 rounded-full bg-gradient-to-r from-emerald-500 via-emerald-600 to-teal-500" />
                </div>

                <div className="flex items-center justify-center gap-4 text-[10px] font-medium text-slate-400 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Ledger Lock
                    </span>
                    <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-500 animate-pulse" />
                        Real-Time Sync
                    </span>
                </div>
            </div>
        </div>
    );
}

export function InlineSyncPill({ label = 'Syncing inventory data...' }) {
    return (
        <div
            role="status"
            aria-live="polite"
            className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] pointer-events-none print:hidden"
        >
            <div className="inline-flex items-center gap-2 rounded-full bg-slate-900/90 text-white px-3.5 py-1.5 text-xs font-semibold shadow-lg border border-emerald-500/30">
                <RefreshCw className="h-3.5 w-3.5 text-emerald-400 animate-spin" />
                <span>{label}</span>
            </div>
        </div>
    );
}

export default InventoryProcessLoader;
