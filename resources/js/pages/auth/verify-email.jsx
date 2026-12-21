import { Head, router, useForm } from '@inertiajs/react';
import { AlertTriangle, LogOut, MailCheck, Send } from 'lucide-react';
import AuthLayout from '../../layouts/AuthLayout';
import { useConfirm } from '../../components/ui/ConfirmationModal';

export default function VerifyEmail({ email = '', isActive = true }) {
    const confirm = useConfirm();
    const { post, processing } = useForm({});

    const resend = async (e) => {
        e.preventDefault();
        const ok = await confirm({
            title: 'Resend Verification Email?',
            message: 'Send a fresh verification link to your registered email address?',
            confirmLabel: 'Resend Email',
            tone: 'emerald',
            details: email ? [{ label: 'Email', value: email }] : [],
        });
        if (!ok) return;
        post('/email/verification-notification', { preserveScroll: true });
    };

    const signOut = async () => {
        const ok = await confirm({
            title: 'Sign Out?',
            message: 'Return to the sign-in screen now?',
            confirmLabel: 'Yes, Sign Out',
            tone: 'rose',
        });
        if (!ok) return;
        router.post('/logout');
    };

    return (
        <AuthLayout
            title="Verify your email address"
            subtitle="Please confirm your email before accessing your StockSync workspace."
        >
            <Head title="Email Verification" />

            <div className="space-y-4">
                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 flex items-start gap-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                        <MailCheck className="h-5 w-5" />
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                        <p className="font-semibold text-slate-900">Verification Required</p>
                        <p className="mt-0.5">
                            Your account email{' '}
                            <strong className="font-mono text-emerald-800">{email}</strong> is not
                            yet verified. Click below to resend a verification link and return to
                            Sign In.
                        </p>
                    </div>
                </div>

                {!isActive && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                            Your account is currently <strong>inactive</strong>. After verifying
                            your email, please contact your <strong>Admin</strong> or{' '}
                            <strong>Operations Head</strong> to activate it.
                        </span>
                    </div>
                )}

                <form onSubmit={resend}>
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition cursor-pointer"
                    >
                        <Send className="h-4 w-4" />
                        {processing ? 'Sending verification email...' : 'Resend Verification Email'}
                    </button>
                </form>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Wrong account?</span>
                    <button
                        type="button"
                        onClick={signOut}
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-rose-700 cursor-pointer"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                    </button>
                </div>
            </div>
        </AuthLayout>
    );
}
