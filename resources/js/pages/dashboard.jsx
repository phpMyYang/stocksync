import { useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { sileo } from 'sileo';
import { Bell, Layers, Radio, Shield, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { CardSkeleton } from '../components/ui/Skeleton';
import { CardHeader, KpiCard } from '../components/ui/Card';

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
            <div className="ss-card overflow-hidden mb-6">
                <CardHeader
                    icon={Sparkles}
                    title={roleTitle}
                    subtitle={roleDescription}
                    tone="emerald"
                    action={
                        <>
                            {role === 'head' && (
                                <Link
                                    href="/head/staff"
                                    className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                                >
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    Staff &amp; Permission Matrix
                                </Link>
                            )}
                            <button
                                type="button"
                                onClick={triggerClientToast}
                                className="ss-btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <Bell className="h-3.5 w-3.5" />
                                Test Client Sileo Toast
                            </button>
                            <button
                                type="button"
                                onClick={previewSkeleton}
                                className="ss-btn-sm border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                            >
                                <Layers className="h-3.5 w-3.5" />
                                Preview Skeleton UI
                            </button>
                        </>
                    }
                />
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
                    <KpiCard
                        icon={UserCheck}
                        tone="emerald"
                        label="Active Role"
                        value={role.toUpperCase()}
                        valueClassName="!text-xl"
                    />
                    <KpiCard
                        icon={Shield}
                        tone="blue"
                        label="Auth Guard"
                        value="Argon2id + RBAC"
                        valueClassName="!text-lg"
                    />
                    <KpiCard
                        icon={Radio}
                        tone="violet"
                        label="Realtime"
                        value="Laravel Reverb"
                        valueClassName="!text-lg"
                    />
                    <KpiCard
                        icon={Layers}
                        tone="slate"
                        label="Enabled Modules"
                        value={
                            role === 'staff'
                                ? Object.values(permissions).filter(Boolean).length
                                : 'Full Scope'
                        }
                        valueClassName="!text-xl"
                    />
                </div>
            )}
        </AppLayout>
    );
}
