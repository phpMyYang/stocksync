import { usePage } from '@inertiajs/react';
import { BookOpen, CheckCircle2, Lock } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { CardHeader } from '../../components/ui/Card';

const MODULE_LIST = [
    { key: 'can_access_pos', label: 'POS Counter' },
    { key: 'can_release_free_supplies', label: 'Free Kit Releasing' },
    { key: 'can_release_dept_requisitions', label: 'Dept Requisition Release' },
    { key: 'can_encode_dept_requisitions', label: 'Dept Requisition Encoding' },
    { key: 'can_stock_in', label: 'Stock-In Receiving' },
];

export default function QuickGuide() {
    const { auth } = usePage().props;
    const perms = auth?.permissions || {};

    return (
        <AppLayout title="Staff Quick Guide">
            <div className="max-w-2xl ss-card overflow-hidden">
                <CardHeader
                    icon={BookOpen}
                    title="Assigned Module Permissions"
                    subtitle="Your sidebar and module access are controlled by the Operations Head"
                    tone="emerald"
                />
                <div className="ss-card-body space-y-4">
                    <p className="text-sm text-slate-600">
                        Only modules currently enabled for your account can be opened. Reach out to
                        your Operations Head if you need additional counter access.
                    </p>

                    <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100 overflow-hidden">
                        {MODULE_LIST.map((mod) => {
                            const enabled = !!perms[mod.key];
                            return (
                                <li
                                    key={mod.key}
                                    className="px-4 py-3 flex items-center justify-between gap-3 bg-white text-sm"
                                >
                                    <span className="font-semibold text-slate-800">
                                        {mod.label}
                                    </span>
                                    <span
                                        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ${
                                            enabled
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : 'bg-slate-100 text-slate-500'
                                        }`}
                                    >
                                        {enabled ? (
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                        ) : (
                                            <Lock className="h-3.5 w-3.5" />
                                        )}
                                        {enabled ? 'Enabled' : 'Disabled'}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </AppLayout>
    );
}
