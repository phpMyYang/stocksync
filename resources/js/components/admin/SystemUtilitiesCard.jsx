import { router } from '@inertiajs/react';
import { Eraser, FileX2, LogOut, Wrench } from 'lucide-react';
import { CardHeader } from '../ui/Card';
import { useConfirm } from '../ui/ConfirmationModal';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function SystemUtilitiesCard({ activeSessions = 0, hasErrors = false }) {
    const { t } = usePreferences();
    const confirm = useConfirm();

    const runAction = async ({ title, message, confirmLabel, tone, url }) => {
        const ok = await confirm({ title, message, confirmLabel, tone });
        if (!ok) return;
        router.post(url, {}, { preserveScroll: true });
    };

    return (
        <div className="ss-card overflow-hidden mb-6">
            <CardHeader
                icon={Wrench}
                title={t('admin.dash.util_title')}
                subtitle={t('admin.dash.util_sub')}
                tone="slate"
            />
            <div className="ss-card-body flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    onClick={() =>
                        runAction({
                            title: t('admin.dash.confirm_cache_title'),
                            message: t('admin.dash.confirm_cache_msg'),
                            confirmLabel: t('admin.dash.clear_cache_btn'),
                            tone: 'blue',
                            url: '/admin/system/clear-cache',
                        })
                    }
                    className="ss-btn border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800"
                >
                    <Eraser className="h-3.5 w-3.5" />
                    {t('admin.dash.clear_cache_btn')}
                </button>

                <button
                    type="button"
                    onClick={() =>
                        runAction({
                            title: t('admin.dash.confirm_logs_title'),
                            message: t('admin.dash.confirm_logs_msg'),
                            confirmLabel: t('admin.dash.clear_logs_btn'),
                            tone: 'amber',
                            url: '/admin/system/clear-logs',
                        })
                    }
                    className={`ss-btn border ${
                        hasErrors
                            ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                >
                    <FileX2 className="h-3.5 w-3.5" />
                    {t('admin.dash.clear_logs_btn')}
                </button>

                <button
                    type="button"
                    onClick={() =>
                        runAction({
                            title: t('admin.dash.confirm_kick_title'),
                            message: t('admin.dash.confirm_kick_msg'),
                            confirmLabel: t('admin.dash.kick_sessions_btn'),
                            tone: 'rose',
                            url: '/admin/maintenance/logout-sessions',
                        })
                    }
                    className="ss-btn border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    {t('admin.dash.kick_sessions_btn')}
                    {activeSessions > 0 && (
                        <span className="ml-1 rounded-full bg-rose-200/70 px-1.5 py-0.5 text-[10px] font-mono font-bold">
                            {activeSessions}
                        </span>
                    )}
                </button>
            </div>
        </div>
    );
}
