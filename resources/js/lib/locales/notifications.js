export const NOTIFICATION_TRANSLATIONS = {
    en: {
        'notif.bell_label': 'Live Notifications',
        'notif.heading': 'Notifications',
        'notif.live_badge': 'Live',
        'notif.refresh_label': 'Refresh notifications',
        'notif.mark_all_read': 'Mark all read',
        'notif.mark_read': 'Mark as read',
        'notif.mark_unread': 'Mark as unread',
        'notif.view_all': 'View All Notifications',
        'notif.open_link': 'Open',
        'notif.tab_all': 'All ({count})',
        'notif.tab_unread': 'Unread ({count})',
        'notif.tab_read': 'Read ({count})',
        'notif.showing_latest': 'Showing latest {count} of {total}',
        'notif.empty_unread_title': 'You are all caught up',
        'notif.empty_unread_desc': 'No unread notifications right now.',
        'notif.empty_all_title': 'No notifications yet',
        'notif.empty_all_desc':
            'Alerts for requisitions, POS shifts, low stock, and system events will stay logged here.',
        'notif.empty_filter_title': 'No matching notifications',
        'notif.empty_filter_desc':
            'Try clearing your search keyword, status tab, or category filter.',
        'notif.just_now': 'Just now',
        'notif.mins_ago': '{count}m ago',
        'notif.hours_ago': '{count}h ago',
        'notif.days_ago': '{count}d ago',
        'notif.toast_new_title': 'New Notification',
        'notif.footer_hint': 'Auto-syncs live every 30s',

        // View All Notifications Page
        'notif.page.kpi_total': 'Total Notifications',
        'notif.page.kpi_total_sub': 'Saved in your notification history',
        'notif.page.kpi_unread': 'Unread',
        'notif.page.kpi_unread_sub': 'Waiting for your review',
        'notif.page.kpi_read': 'Read',
        'notif.page.kpi_read_sub': 'Previously acknowledged alerts',
        'notif.page.search_label': 'Search Notifications',
        'notif.page.search_placeholder': 'Search reference, SKU, receipt, or name...',
        'notif.page.cat_label': 'Category Filter',
        'notif.page.all_categories': 'All Categories',
        'notif.page.list_title': 'Notification History',
        'notif.page.list_sub':
            'Complete per-user alert feed — notifications remain accessible even after tasks are completed',
        'notif.page.item_label': 'notifications',
        'notif.badge_unread': 'Unread',
        'notif.badge_read': 'Read',

        // Categories
        'notif.cat.requisition': 'Requisitions',
        'notif.cat.pos': 'POS & Shifts',
        'notif.cat.inventory': 'Inventory',
        'notif.cat.free_supplies': 'Free Supply Kits',
        'notif.cat.permissions': 'Permissions',
        'notif.cat.system': 'System',
        'notif.cat.audit': 'Audit & Security',

        // Head Notification Messages
        'notif.head.req_title': 'New Requisition: {ref}',
        'notif.head.req_body': '{dept} · Requested by {requester}',
        'notif.head.req_released_title': 'Requisition Released: {ref}',
        'notif.head.req_released_body': '{dept} · Received by {receiver}',
        'notif.head.void_title': 'POS Void Request: {receipt}',
        'notif.head.void_body': '{name} requested a void ({amount})',
        'notif.head.shift_title': 'Closed Shift Awaiting Verification: {shift}',
        'notif.head.shift_body': '{name} declared {amount} in cash drawer',
        'notif.head.adj_title': 'Pending Stock Adjustment: {ref}',
        'notif.head.adj_body': '{product} ({delta})',
        'notif.head.void_override_title': 'POS Voided via Override PIN: {receipt}',
        'notif.head.void_override_body': '{name} voided ({amount}) using {approver} Override PIN',
        'notif.head.dept_locked_title': 'Department PIN Locked: {dept} ({code})',
        'notif.head.dept_locked_body':
            'Locked for {minutes}m after repeated invalid Portal PIN attempts',
        'notif.head.csv_done_title': 'Student CSV Import Finished ({batch})',
        'notif.head.csv_done_body': '{inserted} added · {failed} skipped/failed',
        'notif.head.csv_failed_title': 'Student CSV Import Failed ({batch})',
        'notif.head.csv_failed_body': '{error}',

        // Stock Alerts (Head & Staff)
        'notif.stock.out_title': 'Out of Stock: {name}',
        'notif.stock.low_title': 'Low Stock Alert: {name}',
        'notif.stock.body': 'SKU {sku} · On-hand: {qty} / Min: {min}',

        // Staff Notification Messages
        'notif.staff.req_ready_title': 'Ready for Pickup: {ref}',
        'notif.staff.req_ready_body': '{dept} · Approved for {requester}',
        'notif.staff.shift_open_title': 'Active POS Shift: {shift}',
        'notif.staff.shift_open_body': 'Expected drawer cash: {amount}',
        'notif.staff.shift_verified_title': 'Shift Verified by Head: {shift}',
        'notif.staff.shift_verified_body': 'Remittance reconciled ({amount})',
        'notif.staff.void_approved_title': 'Void Request Approved: {receipt}',
        'notif.staff.void_approved_body':
            'Operations Head approved your void request ({amount}). Stock has been restored.',
        'notif.staff.void_rejected_title': 'Void Request Rejected: {receipt}',
        'notif.staff.void_rejected_body':
            'Operations Head rejected your void request ({amount}). Sale remains active.',
        'notif.staff.adj_approved_title': 'Stock Adjustment Approved: {ref}',
        'notif.staff.adj_rejected_title': 'Stock Adjustment Rejected: {ref}',
        'notif.staff.walkin_approved_title': 'Walk-In Request Approved: {ref}',
        'notif.staff.walkin_approved_body': '{dept} · Approved for {requester}',
        'notif.staff.walkin_rejected_title': 'Walk-In Request Rejected: {ref}',
        'notif.staff.walkin_rejected_body': '{dept} · {remarks}',
        'notif.staff.campaign_title': 'New Free Kit Campaign: {name}',
        'notif.staff.campaign_reopened_title': 'Free Kit Campaign Active: {name}',
        'notif.staff.module_locked_title': 'Module Access Disabled',
        'notif.staff.module_locked_desc':
            'This module is currently disabled for your account. Ask your Operations Head to re-enable it.',
        'notif.staff.campaign_body': 'Open for claiming · Target: {grade}',
        'notif.staff.perms_title': 'Counter Permissions Updated',
        'notif.staff.perms_body':
            'Your Operations Head updated the modules enabled for your staff account.',

        // Admin Notification Messages
        'notif.admin.maint_title': 'Maintenance Mode Enabled',
        'notif.admin.maint_body':
            'Head, Staff, and Department Portal are locked. Admin bypass remains active.',
        'notif.admin.maint_off_title': 'Maintenance Mode Disabled',
        'notif.admin.maint_off_body':
            'Normal access for Head, Staff, and Department Portal has resumed.',
        'notif.admin.failed_jobs_title': '{count} Failed Queue {{count|Job|Jobs}}',
        'notif.admin.failed_jobs_body': 'Inspect queue health and error logs in System Health.',
        'notif.admin.audit_title': 'System Event [{module}] · {action}',
        'notif.admin.audit_body': '{actor}: {desc}',
    },
    fil: {
        'notif.bell_label': 'Live na mga Abiso',
        'notif.heading': 'Mga Abiso',
        'notif.live_badge': 'Live',
        'notif.refresh_label': 'I-refresh ang mga abiso',
        'notif.mark_all_read': 'Markahang nabasa lahat',
        'notif.mark_read': 'Markahang nabasa',
        'notif.mark_unread': 'Markahang hindi pa nababasa',
        'notif.view_all': 'Tingnan Lahat ng Abiso',
        'notif.open_link': 'Buksan',
        'notif.tab_all': 'Lahat ({count})',
        'notif.tab_unread': 'Hindi pa nababasa ({count})',
        'notif.tab_read': 'Nabasa na ({count})',
        'notif.showing_latest': 'Ipinapakita ang huling {count} sa {total}',
        'notif.empty_unread_title': 'Nabasa mo na ang lahat',
        'notif.empty_unread_desc': 'Walang hindi pa nababasang abiso sa ngayon.',
        'notif.empty_all_title': 'Wala pang abiso',
        'notif.empty_all_desc':
            'Mananatiling nakatala rito ang mga abiso para sa requisitions, POS shifts, low stock, at system events.',
        'notif.empty_filter_title': 'Walang tugmang abiso',
        'notif.empty_filter_desc':
            'Subukang burahin ang hinahanap, tab ng estado, o filter ng kategorya.',
        'notif.just_now': 'Ngayon lang',
        'notif.mins_ago': '{count}m ang nakalipas',
        'notif.hours_ago': '{count}o ang nakalipas',
        'notif.days_ago': '{count}a ang nakalipas',
        'notif.toast_new_title': 'Bagong Abiso',
        'notif.footer_hint': 'Awtomatikong nagsi-sync bawat 30s',

        // View All Notifications Page
        'notif.page.kpi_total': 'Kabuuang Abiso',
        'notif.page.kpi_total_sub': 'Naka-save sa iyong kasaysayan ng abiso',
        'notif.page.kpi_unread': 'Hindi Pa Nababasa',
        'notif.page.kpi_unread_sub': 'Naghihintay ng iyong pagsusuri',
        'notif.page.kpi_read': 'Nabasa Na',
        'notif.page.kpi_read_sub': 'Mga abisong nasuri mo na',
        'notif.page.search_label': 'Maghanap ng Abiso',
        'notif.page.search_placeholder': 'Hanapin ang reference, SKU, resibo, o pangalan...',
        'notif.page.cat_label': 'Filter ng Kategorya',
        'notif.page.all_categories': 'Lahat ng Kategorya',
        'notif.page.list_title': 'Kasaysayan ng mga Abiso',
        'notif.page.list_sub':
            'Kumpletong talaan ng mga abiso — nananatiling bukas kahit natapos na ang gawain',
        'notif.page.item_label': 'mga abiso',
        'notif.badge_unread': 'Bago',
        'notif.badge_read': 'Nabasa',

        // Categories
        'notif.cat.requisition': 'Mga Requisition',
        'notif.cat.pos': 'POS at Shift',
        'notif.cat.inventory': 'Imbentaryo',
        'notif.cat.free_supplies': 'Libreng Supply Kit',
        'notif.cat.permissions': 'Mga Pahintulot',
        'notif.cat.system': 'Sistema',
        'notif.cat.audit': 'Audit at Seguridad',

        // Head Notification Messages
        'notif.head.req_title': 'Bagong Requisition: {ref}',
        'notif.head.req_body': '{dept} · Ni-request ni {requester}',
        'notif.head.req_released_title': 'Nailabas na ang Requisition: {ref}',
        'notif.head.req_released_body': '{dept} · Tinanggap ni {receiver}',
        'notif.head.void_title': 'POS Void Request: {receipt}',
        'notif.head.void_body': 'Nag-request ng void si {name} ({amount})',
        'notif.head.shift_title': 'Saradong Shift para Beripikahin: {shift}',
        'notif.head.shift_body': 'Nagdeklara si {name} ng {amount} sa drawer',
        'notif.head.adj_title': 'Nakabinbing Stock Adjustment: {ref}',
        'notif.head.adj_body': '{product} ({delta})',
        'notif.head.void_override_title': 'Na-void via Override PIN: {receipt}',
        'notif.head.void_override_body':
            'Ni-void ni {name} ({amount}) gamit ang Override PIN ni {approver}',
        'notif.head.dept_locked_title': 'Na-lock ang Portal PIN: {dept} ({code})',
        'notif.head.dept_locked_body':
            'Naka-lock ng {minutes}m matapos ang sunod-sunod na maling PIN',
        'notif.head.csv_done_title': 'Tapos na ang Student CSV Import ({batch})',
        'notif.head.csv_done_body': '{inserted} naidagdag · {failed} nalaktawan/nabigo',
        'notif.head.csv_failed_title': 'Nabigo ang Student CSV Import ({batch})',
        'notif.head.csv_failed_body': '{error}',

        // Stock Alerts (Head & Staff)
        'notif.stock.out_title': 'Ubos na ang Stock: {name}',
        'notif.stock.low_title': 'Alerto sa Low Stock: {name}',
        'notif.stock.body': 'SKU {sku} · Nasa stock: {qty} / Min: {min}',

        // Staff Notification Messages
        'notif.staff.req_ready_title': 'Handa nang Kunin: {ref}',
        'notif.staff.req_ready_body': '{dept} · Aprubado para kay {requester}',
        'notif.staff.shift_open_title': 'Aktibong POS Shift: {shift}',
        'notif.staff.shift_open_body': 'Inaasahang pera sa drawer: {amount}',
        'notif.staff.shift_verified_title': 'Bineripika ng Head ang Shift: {shift}',
        'notif.staff.shift_verified_body': 'Na-reconcile ang remittance ({amount})',
        'notif.staff.void_approved_title': 'Aprubado ang Void Request: {receipt}',
        'notif.staff.void_approved_body':
            'Inaprubahan ng Head ang void request ({amount}). Naibalik na ang stock.',
        'notif.staff.void_rejected_title': 'Tinanggihan ang Void Request: {receipt}',
        'notif.staff.void_rejected_body':
            'Tinanggihan ng Head ang void request ({amount}). Nananatiling aktibo ang benta.',
        'notif.staff.adj_approved_title': 'Aprubado ang Stock Adjustment: {ref}',
        'notif.staff.adj_rejected_title': 'Tinanggihan ang Stock Adjustment: {ref}',
        'notif.staff.walkin_approved_title': 'Aprubado ang Walk-In Request: {ref}',
        'notif.staff.walkin_approved_body': '{dept} · Aprubado para kay {requester}',
        'notif.staff.walkin_rejected_title': 'Tinanggihan ang Walk-In Request: {ref}',
        'notif.staff.walkin_rejected_body': '{dept} · {remarks}',
        'notif.staff.campaign_title': 'Bagong Libreng Kit Campaign: {name}',
        'notif.staff.campaign_reopened_title': 'Aktibo na ang Libreng Kit Campaign: {name}',
        'notif.staff.module_locked_title': 'Nakapatay ang Access sa Module',
        'notif.staff.module_locked_desc':
            'Kasalukuyang naka-disable ang module na ito sa iyong account. Makipag-ugnayan sa iyong Operations Head.',
        'notif.staff.campaign_body': 'Bukas para sa pagkuha · Target: {grade}',
        'notif.staff.perms_title': 'Na-update ang mga Pahintulot sa Counter',
        'notif.staff.perms_body':
            'Binago ng iyong Operations Head ang mga aktibong module para sa iyong account.',

        // Admin Notification Messages
        'notif.admin.maint_title': 'Naka-on ang Maintenance Mode',
        'notif.admin.maint_body':
            'Naka-lock ang Head, Staff, at Department Portal. Bukas ang Admin bypass.',
        'notif.admin.maint_off_title': 'Naka-off na ang Maintenance Mode',
        'notif.admin.maint_off_body':
            'Bumalik na ang normal na access ng Head, Staff, at Department Portal.',
        'notif.admin.failed_jobs_title': '{count} Nabigong Queue Job',
        'notif.admin.failed_jobs_body':
            'Suriin ang estado ng queue at error logs sa Kalusugan ng Sistema.',
        'notif.admin.audit_title': 'System Event [{module}] · {action}',
        'notif.admin.audit_body': '{actor}: {desc}',
    },
};
