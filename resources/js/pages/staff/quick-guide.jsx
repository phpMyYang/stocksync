import { usePage } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';

export default function QuickGuide() {
    const { auth } = usePage().props;
    const perms = auth?.permissions || {};

    return (
        <AppLayout title="Staff Quick Guide">
            <div className="rounded-xl bg-white border border-emerald-100 p-6 space-y-4">
                <p className="text-sm text-slate-600">
                    Your sidebar and module access are controlled by the Operations Head. Only
                    modules currently enabled for your account can be opened.
                </p>

                <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                    <li>
                        <strong>POS Counter:</strong>{' '}
                        {perms.can_access_pos ? 'Enabled' : 'Disabled'}
                    </li>
                    <li>
                        <strong>Free Kit Releasing:</strong>{' '}
                        {perms.can_release_free_supplies ? 'Enabled' : 'Disabled'}
                    </li>
                    <li>
                        <strong>Dept Requisition Release:</strong>{' '}
                        {perms.can_release_dept_requisitions ? 'Enabled' : 'Disabled'}
                    </li>
                    <li>
                        <strong>Dept Requisition Encoding:</strong>{' '}
                        {perms.can_encode_dept_requisitions ? 'Enabled' : 'Disabled'}
                    </li>
                    <li>
                        <strong>Stock-In Receiving:</strong>{' '}
                        {perms.can_stock_in ? 'Enabled' : 'Disabled'}
                    </li>
                </ul>
            </div>
        </AppLayout>
    );
}
