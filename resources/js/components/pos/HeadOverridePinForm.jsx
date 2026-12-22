import { useForm } from '@inertiajs/react';
import { KeyRound, Lock, Save, ShieldCheck } from 'lucide-react';
import FieldLabel from '../ui/FieldLabel';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';

export default function HeadOverridePinForm({ hasOverridePin = false }) {
    const confirm = useConfirm();
    const pinForm = useForm({
        current_password: '',
        override_pin: '',
        override_pin_confirmation: '',
    });

    const savePin = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Update Head Override PIN?',
            message:
                'Your new 6-digit Override PIN will replace the previous PIN for POS void approvals.',
            confirmLabel: 'Update PIN',
            tone: 'amber',
        });
        if (!ok) return;
        pinForm.put('/head/pos/override-pin', {
            preserveScroll: true,
            onSuccess: () => pinForm.reset(),
        });
    };

    return (
        <form onSubmit={savePin} className="ss-card overflow-hidden mb-6">
            <CardHeader
                icon={KeyRound}
                title="Head Override PIN (6 Digits)"
                subtitle="Used to authorize immediate POS void transactions at the counter."
                tone={hasOverridePin ? 'emerald' : 'amber'}
                compact
                action={
                    <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                            hasOverridePin
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                        }`}
                    >
                        {hasOverridePin ? 'PIN Configured' : 'PIN Not Set'}
                    </span>
                }
            />
            <div className="ss-card-body">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                    <div>
                        <FieldLabel icon={Lock} required>
                            Current Password
                        </FieldLabel>
                        <input
                            type="password"
                            required
                            placeholder="Enter password"
                            value={pinForm.data.current_password}
                            onChange={(e) => pinForm.setData('current_password', e.target.value)}
                            className="ss-input"
                        />
                        {pinForm.errors.current_password && (
                            <p className="text-[11px] text-rose-600 mt-1">
                                {pinForm.errors.current_password}
                            </p>
                        )}
                    </div>
                    <div>
                        <FieldLabel
                            icon={KeyRound}
                            required
                            value={pinForm.data.override_pin}
                            maxLength={6}
                        >
                            New 6-Digit PIN
                        </FieldLabel>
                        <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            placeholder="••••••"
                            value={pinForm.data.override_pin}
                            onChange={(e) => pinForm.setData('override_pin', e.target.value)}
                            className="ss-input font-mono tracking-widest"
                        />
                        {pinForm.errors.override_pin && (
                            <p className="text-[11px] text-rose-600 mt-1">
                                {pinForm.errors.override_pin}
                            </p>
                        )}
                    </div>
                    <div>
                        <FieldLabel
                            icon={ShieldCheck}
                            required
                            value={pinForm.data.override_pin_confirmation}
                            maxLength={6}
                        >
                            Confirm PIN
                        </FieldLabel>
                        <input
                            type="password"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            placeholder="••••••"
                            value={pinForm.data.override_pin_confirmation}
                            onChange={(e) =>
                                pinForm.setData('override_pin_confirmation', e.target.value)
                            }
                            className="ss-input font-mono tracking-widest"
                        />
                    </div>
                    <div>
                        <button
                            type="submit"
                            disabled={pinForm.processing}
                            className="ss-btn w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                        >
                            <Save className="h-3.5 w-3.5" />
                            {pinForm.processing ? 'Updating...' : 'Update Override PIN'}
                        </button>
                    </div>
                </div>
            </div>
        </form>
    );
}
