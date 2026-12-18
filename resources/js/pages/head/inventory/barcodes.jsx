import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '../../../layouts/AppLayout';
import BarcodeSvg from '../../../components/BarcodeSvg';

export default function BarcodesIndex({ products = [], search: initialSearch = '' }) {
    const [search, setSearch] = useState(initialSearch);
    const [copies, setCopies] = useState(() => {
        const init = {};
        products.forEach((p) => {
            init[p.id] = 1;
        });
        return init;
    });

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/head/inventory/barcodes', search ? { search } : {}, {
            preserveState: true,
            replace: true,
        });
    };

    const labels = [];
    products.forEach((p) => {
        const count = Math.max(0, Math.min(30, Number(copies[p.id] ?? 1)));
        for (let i = 0; i < count; i++) {
            labels.push({ ...p, key: `${p.id}-${i}` });
        }
    });

    return (
        <AppLayout title="Printable Barcode Sticker Labels">
            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
                <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Filter by product, SKU, or barcode..."
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm w-64"
                    />
                    <button
                        type="submit"
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold px-3 py-2 cursor-pointer"
                    >
                        Filter
                    </button>
                </form>

                <button
                    type="button"
                    onClick={() => window.print()}
                    disabled={labels.length === 0}
                    className="rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 cursor-pointer"
                >
                    Print {labels.length} Sticker Label(s)
                </button>
            </div>

            <div className="rounded-xl bg-white border border-emerald-100 p-4 mb-6 overflow-x-auto print:hidden">
                <p className="text-xs font-bold uppercase text-slate-500 mb-2">
                    Sticker Quantity per Product
                </p>
                <div className="flex flex-wrap gap-3">
                    {products.map((p) => (
                        <label
                            key={p.id}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                        >
                            <span className="font-medium text-slate-700 max-w-[160px] truncate">
                                {p.name}
                            </span>
                            <input
                                type="number"
                                min="0"
                                max="30"
                                value={copies[p.id] ?? 1}
                                onChange={(e) =>
                                    setCopies((prev) => ({ ...prev, [p.id]: e.target.value }))
                                }
                                className="w-14 rounded border border-slate-300 px-1.5 py-0.5 text-center font-mono"
                            />
                        </label>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 gap-3">
                {labels.map((item) => (
                    <div
                        key={item.key}
                        className="rounded-lg bg-white border border-slate-300 p-3 text-center break-inside-avoid"
                    >
                        <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500 mb-1.5">
                            {item.sku} ·{' '}
                            {item.product_type === 'school_supply_sale'
                                ? `₱${Number(item.selling_price).toFixed(2)}`
                                : item.unit_of_measure}
                        </p>
                        <BarcodeSvg value={item.barcode || item.sku} />
                    </div>
                ))}
                {labels.length === 0 && (
                    <p className="col-span-full text-center text-sm text-slate-500 py-8">
                        No labels selected for printing.
                    </p>
                )}
            </div>
        </AppLayout>
    );
}
