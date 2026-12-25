import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { InlineSyncPill, InventoryProcessLoader } from './InventoryProcessLoader';
import { PublicPageSkeleton } from './Skeleton';
import {
    emitNavLoadingState,
    PROCESS_START_EVENT,
    PROCESS_STOP_EVENT,
    SYNC_PULSE_EVENT,
    resolveProcessCopy,
} from '../../hooks/use-navigation-loading';

const WORKSPACE_PREFIXES = [
    '/admin',
    '/head',
    '/staff',
    '/settings',
    '/notifications',
    '/help-center',
];

function isWorkspacePath(pathname) {
    return WORKSPACE_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
}

function parseVisitUrl(urlInput) {
    try {
        return urlInput instanceof URL
            ? urlInput
            : new URL(String(urlInput), window.location.origin);
    } catch {
        return new URL(window.location.href);
    }
}

export default function GlobalLoadingManager({ schoolName = 'StockSync Academy' }) {
    const [booting, setBooting] = useState(true);
    const [processState, setProcessState] = useState(null);
    const [publicNavigating, setPublicNavigating] = useState(false);
    const [syncingSamePage, setSyncingSamePage] = useState(false);
    const [syncLabel, setSyncLabel] = useState('Syncing inventory data...');
    const syncPulseTimerRef = useRef(null);

    const activeKindRef = useRef(null);
    const startedAtRef = useRef(0);
    const hideTimerRef = useRef(null);
    const failsafeTimerRef = useRef(null);

    useEffect(() => {
        const bootTimer = setTimeout(() => setBooting(false), 220);
        return () => clearTimeout(bootTimer);
    }, []);

    useEffect(() => {
        const clearTimers = () => {
            if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
            if (failsafeTimerRef.current) clearTimeout(failsafeTimerRef.current);
        };

        const resetAll = () => {
            clearTimers();
            activeKindRef.current = null;
            setProcessState(null);
            setPublicNavigating(false);
            setSyncingSamePage(false);
            emitNavLoadingState({
                isNavigating: false,
                isWorkspaceTarget: false,
                isSyncingSamePage: false,
            });
        };

        const offStart = router.on('start', (event) => {
            clearTimers();
            const visit = event?.detail?.visit || {};
            const method = String(visit.method || 'get').toLowerCase();
            const targetUrl = parseVisitUrl(visit.url);
            const targetPath = targetUrl.pathname;
            const currentPath = window.location.pathname;
            startedAtRef.current = Date.now();

            failsafeTimerRef.current = setTimeout(resetAll, 15000);

            // Show Inventory Process Loader for mutations AND Department Portal ?ref= tracking
            const isPortalTracking =
                targetPath === '/request-supplies' && targetUrl.searchParams.has('ref');

            if (method !== 'get' || isPortalTracking) {
                activeKindRef.current = 'process';
                setPublicNavigating(false);
                setSyncingSamePage(false);
                setProcessState(resolveProcessCopy(targetPath, method));
                emitNavLoadingState({
                    isNavigating: false,
                    isWorkspaceTarget: false,
                    isSyncingSamePage: false,
                });
                return;
            }

            if (targetPath === currentPath) {
                activeKindRef.current = 'sync';
                setSyncingSamePage(true);
                emitNavLoadingState({
                    isNavigating: false,
                    isWorkspaceTarget: false,
                    isSyncingSamePage: true,
                });
                return;
            }

            const stayingInWorkspace = isWorkspacePath(currentPath) && isWorkspacePath(targetPath);
            activeKindRef.current = 'navigate';

            if (stayingInWorkspace) {
                setPublicNavigating(false);
                emitNavLoadingState({
                    isNavigating: true,
                    isWorkspaceTarget: true,
                    isSyncingSamePage: false,
                });
            } else {
                setPublicNavigating(true);
                emitNavLoadingState({
                    isNavigating: true,
                    isWorkspaceTarget: false,
                    isSyncingSamePage: false,
                });
            }
        });

        const finishHandler = () => {
            const kind = activeKindRef.current;
            if (!kind) return;

            const minDuration = kind === 'process' ? 240 : kind === 'navigate' ? 160 : 140;
            const elapsed = Date.now() - startedAtRef.current;
            const remaining = Math.max(0, minDuration - elapsed);

            if (remaining > 0) {
                hideTimerRef.current = setTimeout(resetAll, remaining);
            } else {
                resetAll();
            }
        };

        const offFinish = router.on('finish', finishHandler);
        const offInvalid = router.on('invalid', resetAll);
        const offException = router.on('exception', resetAll);

        const onManualStart = (e) => {
            clearTimers();
            activeKindRef.current = 'process';
            startedAtRef.current = Date.now();
            setProcessState({
                title: e.detail?.title || 'Processing Inventory',
                subtitle: e.detail?.subtitle || 'Syncing records securely...',
            });
        };

        const onManualStop = () => finishHandler();

        window.addEventListener(PROCESS_START_EVENT, onManualStart);
        const onSyncPulse = (e) => {
            if (syncPulseTimerRef.current) clearTimeout(syncPulseTimerRef.current);
            setSyncLabel(e.detail?.label || 'Syncing inventory data...');
            setSyncingSamePage(true);
            syncPulseTimerRef.current = setTimeout(() => {
                setSyncingSamePage(false);
            }, e.detail?.duration || 320);
        };

        window.addEventListener(PROCESS_STOP_EVENT, onManualStop);
        window.addEventListener(SYNC_PULSE_EVENT, onSyncPulse);

        return () => {
            clearTimers();
            offStart();
            offFinish();
            offInvalid();
            offException();
            window.removeEventListener(PROCESS_START_EVENT, onManualStart);
            if (syncPulseTimerRef.current) clearTimeout(syncPulseTimerRef.current);
            window.removeEventListener(PROCESS_STOP_EVENT, onManualStop);
            window.removeEventListener(SYNC_PULSE_EVENT, onSyncPulse);
        };
    }, []);

    if (booting) {
        return (
            <InventoryProcessLoader
                isBoot
                title={`Loading ${schoolName}`}
                subtitle="Initializing inventory workspace, POS engine, and live sync..."
            />
        );
    }

    if (processState) {
        return (
            <InventoryProcessLoader title={processState.title} subtitle={processState.subtitle} />
        );
    }

    if (publicNavigating) {
        return <PublicPageSkeleton />;
    }

    if (syncingSamePage) {
        return <InlineSyncPill label={syncLabel} />;
    }

    return null;
}
