import { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import AppLayout from '../layouts/AppLayout';
import { CardSkeleton } from '../components/ui/Skeleton';

export default function Dashboard({
    roleTitle = 'StockSync Workspace',
    roleDescription = 'Role-isolated operational workspace.',
}) {
    const [loadingPreview, setLoadingPreview] = useState(false);
    const { auth } = usePage().props;
    const role = auth?.user?.role || 'staff';
    const permissions = auth?.permissions || {};

    const triggerClientToast = () => {
        sileo.success({
            title: 'Client Toast Ready',
            description: 'Sileo client notification is working properly.',
        });
    };

    const previewSkeleton = () => {
        setLoadingPreview(true);
        setTimeout(() => setLoadingPreview(false), 900);
    };

    return (
        <AppLayout title={roleTitle}>
            <div className="rounded-xl bg-white border border-emerald-100 p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-sm text-slate-600">{roleDescription}</p>
                    {role === 'head' && (
                        <div className="mt-3">
                            <Link
                                href="/head/staff"
                                className="inline-flex items-center rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2"
                            >
                                Open Staff &amp; Permission Matrix
                            </Link>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={triggerClientToast}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3.5 py-2 cursor-pointer"
                    >
                        Test Client Sileo Toast
                    </button>
                    <button
                        type="button"
                        onClick={previewSkeleton}
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3.5 py-2 cursor-pointer"
                    >
                        Preview Skeleton UI
                    </button>
                </div>
            </div>

            {loadingPreview ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <CardSkeleton />
                    <CardSkeleton />
                    <CardSkeleton />
                    <CardSkeleton />
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-xl bg-white border border-emerald-100 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-400">
                            Active Role
                        </p>
                        <p className="text-xl font-bold text-slate-900 mt-1 uppercase">{role}</p>
                    </div>
                    <div className="rounded-xl bg-white border border-emerald-100 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-400">Auth Guard</p>
                        <p className="text-xl font-bold text-emerald-700 mt-1">Argon2id + RBAC</p>
                    </div>
                    <div className="rounded-xl bg-white border border-emerald-100 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-400">Realtime</p>
                        <p className="text-xl font-bold text-slate-900 mt-1">Laravel Reverb</p>
                    </div>
                    <div className="rounded-xl bg-white border border-emerald-100 p-4">
                        <p className="text-xs font-semibold uppercase text-slate-400">
                            Enabled Modules
                        </p>
                        <p className="text-xl font-bold text-slate-900 mt-1">
                            {role === 'staff'
                                ? Object.values(permissions).filter(Boolean).length
                                : 'Full Role Scope'}
                        </p>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
