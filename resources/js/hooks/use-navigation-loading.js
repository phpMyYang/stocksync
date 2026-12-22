import { useEffect, useState } from 'react';

const NAV_STATE_EVENT = 'stocksync:nav-loading-state';
const PROCESS_START_EVENT = 'stocksync:process-start';
const PROCESS_STOP_EVENT = 'stocksync:process-stop';
const SYNC_PULSE_EVENT = 'stocksync:sync-pulse';

let currentNavState = {
    isNavigating: false,
    isWorkspaceTarget: false,
    isSyncingSamePage: false,
};

export function emitNavLoadingState(next) {
    currentNavState = { ...currentNavState, ...next };
    window.dispatchEvent(new CustomEvent(NAV_STATE_EVENT, { detail: currentNavState }));
}

export function startInventoryProcess(title, subtitle) {
    window.dispatchEvent(new CustomEvent(PROCESS_START_EVENT, { detail: { title, subtitle } }));
}

export function stopInventoryProcess() {
    window.dispatchEvent(new CustomEvent(PROCESS_STOP_EVENT));
}

export function triggerInlineSync(label = 'Syncing inventory data...', duration = 320) {
    window.dispatchEvent(new CustomEvent(SYNC_PULSE_EVENT, { detail: { label, duration } }));
}

export function useNavigationLoading() {
    const [state, setState] = useState(currentNavState);

    useEffect(() => {
        const handler = (e) => setState(e.detail);
        window.addEventListener(NAV_STATE_EVENT, handler);
        return () => window.removeEventListener(NAV_STATE_EVENT, handler);
    }, []);

    return state;
}

export function resolveProcessCopy(urlString = '', method = 'post') {
    const path = String(urlString).toLowerCase();

    if (path.includes('/request-supplies')) {
        if (method === 'get') {
            return {
                title: 'Tracking Supply Requisition',
                subtitle: 'Checking live approval status, remarks, and approved quantities...',
            };
        }

        return {
            title: 'Submitting Supply Requisition',
            subtitle: 'Verifying department PIN, security check, and office supply request...',
        };
    }
    if (path.includes('/pos/checkout')) {
        return {
            title: 'Processing POS Checkout',
            subtitle: 'Deducting stock atomically and preparing official receipt...',
        };
    }
    if (path.includes('/pos/shifts')) {
        return {
            title: 'Updating Cash Drawer Shift',
            subtitle: 'Recording cash float, remittance variance, and shift log...',
        };
    }
    if (path.includes('/void')) {
        return {
            title: 'Processing Void Request',
            subtitle: 'Verifying authorization and updating inventory stock card...',
        };
    }
    if (path.includes('/stock-in') || path.includes('/inventory/products')) {
        return {
            title: 'Syncing Inventory Catalog',
            subtitle: 'Writing movement to the digital stock card ledger...',
        };
    }
    if (path.includes('/adjustments')) {
        return {
            title: 'Processing Stock Adjustment',
            subtitle: 'Reconciling physical count and updating balance...',
        };
    }
    if (path.includes('/requisitions')) {
        return {
            title: 'Processing Supply Requisition',
            subtitle: 'Updating department requisition status and stock allocation...',
        };
    }
    if (path.includes('/free-supplies') || path.includes('/students')) {
        return {
            title: 'Processing Student Supplies',
            subtitle: 'Checking eligibility, double-claim lock, and kit balances...',
        };
    }
    if (path.includes('/backups') || path.includes('/recycle-bin')) {
        return {
            title: 'Running System Operation',
            subtitle: 'Executing verified database maintenance safely...',
        };
    }
    if (
        path.includes('/login') ||
        path.includes('/logout') ||
        path.includes('/password') ||
        path.includes('/email/verification')
    ) {
        return {
            title: 'Securing Session',
            subtitle: 'Verifying credentials and role access controls...',
        };
    }

    return {
        title: method === 'delete' ? 'Archiving Record' : 'Processing Inventory Action',
        subtitle: 'Saving changes and syncing StockSync records...',
    };
}

export { PROCESS_START_EVENT, PROCESS_STOP_EVENT, SYNC_PULSE_EVENT };
