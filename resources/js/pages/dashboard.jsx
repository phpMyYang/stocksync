import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { sileo } from 'sileo';
import AppLayout from '@/layouts/AppLayout';
import { PageSkeleton } from '@/components/ui/Skeleton';

export default function Dashboard({ stack }) {
    const [previewSkeleton, setPreviewSkeleton] = useState(false);

    return (
        <AppLayout title="Phase 2 Foundation Check">
            <Head title="Dashboard" />

            <div className="mb-6 flex flex-wrap gap-3">
                <button
                    type="button"
                    onClick={() =>
                        sileo.success({
                            title: 'Sileo Active',
                            description: 'Global toast notifications are ready for StockSync v2.',
                        })
                    }
                    className="rounded-lg bg-[#B0DB9C] px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-emerald-300"
                >
                    Test Client Sileo Toast
                </button>
                <button
                    type="button"
                    onClick={() => router.post('/dev/test-flash')}
                    className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-[#ECFAE5]"
                >
                    Test Inertia Flash Toast
                </button>
                <button
                    type="button"
                    onClick={() => setPreviewSkeleton((prev) => !prev)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                    {previewSkeleton ? 'Hide Skeleton' : 'Preview Skeleton UI'}
                </button>
            </div>

            {previewSkeleton ? (
                <PageSkeleton />
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.entries(stack).map(([label, value]) => (
                        <div
                            key={label}
                            className="rounded-xl border border-[#DDF6D2] bg-white p-5 shadow-xs"
                        >
                            <p className="text-xs font-medium uppercase text-slate-400">{label}</p>
                            <p className="mt-1 text-lg font-bold text-slate-900">{value}</p>
                        </div>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
