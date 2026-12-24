export const ADMIN_OPS_TRANSLATIONS = {
    en: {
        // Audit Trail
        'admin.audit.all_modules': 'All Modules',
        'admin.audit.search_label': 'Search Audit Logs',
        'admin.audit.search_placeholder': 'Search action, description, or IP...',
        'admin.audit.module_filter': 'Module Filter',
        'admin.audit.module_search': 'Search module...',
        'admin.audit.table_title': 'Immutable System Activity Logs',
        'admin.audit.table_sub': 'Tamper-evident chronological audit records across all roles',
        'admin.audit.col_timestamp': 'Timestamp',
        'admin.audit.col_actor': 'Actor',
        'admin.audit.col_module_action': 'Module / Action',
        'admin.audit.col_desc': 'Description',
        'admin.audit.col_ip': 'IP',
        'admin.audit.empty_match_title': 'No matching audit entries',
        'admin.audit.empty_match_desc':
            'Try clearing or adjusting your search keywords, module filter, or date range.',
        'admin.audit.empty_title': 'No audit entries recorded yet',
        'admin.audit.empty_desc':
            'System-wide security and operational actions will automatically appear here.',
        'admin.audit.item_label': 'audit logs',
        'admin.audit.role_filter': 'Role Filter',
        'admin.audit.all_roles': 'All Roles',
        'admin.audit.actor_filter': 'Actor Filter',
        'admin.audit.all_actors': 'All Actors',
        'admin.audit.actor_search': 'Search actor...',
        'admin.audit.system_role': 'System (Automated)',
        'admin.audit.export_csv': 'Export CSV',
        'admin.audit.confirm_export_title': 'Export Audit Logs to CSV?',
        'admin.audit.confirm_export_msg':
            'Download the currently filtered audit trail records as a CSV file?',
        'admin.audit.confirm_export_btn': 'Download CSV',
        'admin.audit.export_records_detail': 'Matching Records',
        'admin.audit.archive_prune_btn': 'Archive & Prune Expired',
        'admin.audit.archive_modal_title': 'Archive & Prune Expired Audit Logs',
        'admin.audit.archive_modal_sub':
            'Export expired records into a SHA-256 verified CSV archive before pruning.',
        'admin.audit.archive_guard_notice':
            'For tamper-evident compliance, logs newer than the retention period (minimum 90 days) can never be pruned. Expired rows are archived and SHA-256 verified on disk first, and this action is permanently logged.',
        'admin.audit.retention_label': 'Retention Policy',
        'admin.audit.cutoff_label': 'Cutoff Date',
        'admin.audit.expired_ready_label': 'Expired Records',
        'admin.audit.type_archive_label': 'Type ARCHIVE to confirm',
        'admin.audit.admin_password_label': 'Confirm Admin Password',
        'admin.audit.admin_password_placeholder': 'Enter your current Admin password',
        'admin.audit.archive_submit_btn': 'Verify, Archive & Prune',
        'admin.audit.archiving_btn': 'Archiving & Pruning...',
        'admin.audit.archives_card_title': 'Verified Audit Trail Archives (SHA-256)',
        'admin.audit.archives_card_sub':
            'Tamper-evident CSV archives generated before pruning expired logs',
        'admin.audit.archives_empty_title': 'No Audit Archives Yet',
        'admin.audit.archives_empty_desc':
            'When expired audit logs older than the retention window are archived and pruned, their SHA-256 verified CSV snapshots will appear here.',
        'admin.audit.download_archive': 'Download Verified CSV',
        'admin.audit.inspect_action': 'Inspect Details',
        'admin.audit.modal_title': 'Audit Entry Metadata',
        'admin.audit.modal_target': 'Auditable Target',
        'admin.audit.modal_agent': 'User Agent',
        'admin.audit.modal_props': 'Event Properties (JSON)',
        'admin.audit.modal_no_props': 'No additional metadata properties recorded for this entry.',

        // Database Backups
        'admin.bak.banner_prefix': 'Snapshots are generated with',
        'admin.bak.banner_suffix':
            'and verified using SHA-256 checksums before any restore is permitted.',
        'admin.bak.generating': 'Generating Dump...',
        'admin.bak.create_btn': 'Create Database Backup',
        'admin.bak.restore_title': 'Confirm Database Restore:',
        'admin.bak.restore_desc_prefix':
            'This will overwrite the current MariaDB database with the selected verified snapshot. Type',
        'admin.bak.restore_desc_suffix': 'to proceed.',
        'admin.bak.type_restore_label': 'Type RESTORE to Confirm',
        'admin.bak.type_restore_placeholder': 'Type RESTORE',
        'admin.bak.restoring': 'Restoring...',
        'admin.bak.execute_btn': 'Execute Restore',
        'admin.bak.table_title': 'Stored MariaDB Snapshots',
        'admin.bak.table_sub': 'Download, verify SHA-256 integrity, or restore database backups',
        'admin.bak.col_filename': 'Filename',
        'admin.bak.col_size': 'Size',
        'admin.bak.col_created': 'Created',
        'admin.bak.col_integrity': 'Integrity',
        'admin.bak.verified': 'Verified',
        'admin.bak.sha_verified': 'SHA-256 Verified',
        'admin.bak.unverified': 'Unverified',
        'admin.bak.checksum_error': 'Checksum Missing/Mismatch',
        'admin.bak.download_action': 'Download Snapshot',
        'admin.bak.restore_action': 'Restore Database',
        'admin.bak.delete_action': 'Delete Backup',
        'admin.bak.empty_title': 'No database backups stored yet',
        'admin.bak.empty_desc':
            'Create your first SHA-256 verified MariaDB snapshot so you can recover safely anytime.',
        'admin.bak.item_label': 'backups',
        'admin.bak.confirm_dl_title': 'Download Database Backup File?',
        'admin.bak.confirm_dl_msg': 'Download this MariaDB SQL snapshot to your local machine.',
        'admin.bak.confirm_create_title': 'Create Database Backup Snapshot?',
        'admin.bak.confirm_create_msg':
            'Generate a new SHA-256 verified MariaDB dump snapshot now?',
        'admin.bak.confirm_create_btn': 'Create Backup',
        'admin.bak.confirm_restore_title': 'Execute Full Database Restore?',
        'admin.bak.confirm_restore_msg':
            'WARNING: This will permanently overwrite the live MariaDB database with the selected backup.',
        'admin.bak.backup_file': 'Backup File',
        'admin.bak.confirm_del_title': 'Permanently Delete Backup File?',
        'admin.bak.confirm_del_msg':
            'This snapshot and its checksum file will be permanently removed from disk.',
        'admin.bak.upload_btn': 'Upload .SQL Backup',
        'admin.bak.uploading': 'Uploading...',
        'admin.bak.upload_label': 'Select External .SQL File (Max 50MB)',
        'admin.bak.upload_hint':
            'Uploaded snapshots receive an automatic SHA-256 checksum for safe restoration.',
        'admin.bak.confirm_upload_title': 'Upload External SQL Backup?',
        'admin.bak.confirm_upload_msg':
            'Store this .sql file in the server backup directory with a generated SHA-256 checksum?',
        'admin.bak.auto_backup_note':
            'Daily automated backups run at 02:00 via scheduler (keeps last 7 auto-snapshots).',

        // Recycle Bin
        'admin.bin.all_types': 'All Record Types',
        'admin.bin.filter_label': 'Record Type Filter',
        'admin.bin.filter_search': 'Search record type...',
        'admin.bin.retention_note': 'Auto-purge retention policy:',
        'admin.bin.purge_expired_btn': 'Run Expired Purge Now',
        'admin.bin.table_title': 'Archived & Soft-Deleted Records',
        'admin.bin.table_sub': 'Restore records to active tables or purge them permanently',
        'admin.bin.item_selected': '{{count|trashed record|trashed records}}',
        'admin.bin.item_label': 'trashed records',
        'admin.bin.restore_selected': 'Restore Selected',
        'admin.bin.purge_selected': 'Purge Selected',
        'admin.bin.select_all_aria': 'Select all trashed records on this page',
        'admin.bin.col_record': 'Record',
        'admin.bin.col_deleted': 'Deleted At',
        'admin.bin.col_purge': 'Scheduled Purge',
        'admin.bin.restore_action': 'Restore Record',
        'admin.bin.purge_action': 'Purge Permanently',
        'admin.bin.empty_filtered_title': 'No archived records for this type',
        'admin.bin.empty_filtered_desc':
            'Switch back to All Record Types to view archived items from other modules.',
        'admin.bin.empty_title': 'Recycle Bin is clean',
        'admin.bin.empty_desc':
            'Archived products, students, departments, and accounts will appear here before auto-purge.',
        'admin.bin.show_all_types': 'Show All Record Types',
        'admin.bin.confirm_bulk_restore_title': 'Restore Selected Records?',
        'admin.bin.confirm_bulk_restore_msg':
            'All selected archived records will be restored back to active tables.',
        'admin.bin.confirm_bulk_restore_btn': 'Restore {count} {{count|Record|Records}}',
        'admin.bin.confirm_bulk_purge_title': 'Permanently Purge Selected Records?',
        'admin.bin.confirm_bulk_purge_msg':
            'WARNING: Selected records will be permanently erased and cannot be recovered.',
        'admin.bin.confirm_bulk_purge_btn': 'Purge {count} {{count|Record|Records}}',
        'admin.bin.confirm_restore_title': 'Restore Archived Record?',
        'admin.bin.confirm_restore_msg':
            'This record will be restored back to active system tables.',
        'admin.bin.confirm_purge_title': 'Permanently Purge Record?',
        'admin.bin.confirm_purge_msg':
            'This permanently erases the record from the database and cannot be undone.',
        'admin.bin.confirm_expired_title': 'Purge All Expired Recycle Bin Records?',
        'admin.bin.confirm_expired_msg':
            'Records older than the {days}-day retention policy will be permanently erased.',
        'admin.bin.confirm_expired_btn': 'Run Expired Purge',
        'admin.bin.search_label': 'Search Archived Records',
        'admin.bin.search_placeholder': 'Search by name, SKU, student number, or ID...',
        'admin.bin.total_badge': '{count} {{count|archived record|archived records}} total',
        'admin.bin.capped_notice':
            'Showing latest {shown} of {total} matching records — refine your search to locate older items.',

        // Support Inspection
        'admin.insp.readonly_prefix': 'Read-Only Mode:',
        'admin.insp.readonly_body':
            'This inspection view lets System Admins debug operational data reported by Head or Staff without modifying live inventory, POS, or requisition records.',
        'admin.insp.tab_inventory': 'Inventory Catalog',
        'admin.insp.tab_pos': 'POS Sales',
        'admin.insp.tab_requisitions': 'Dept Requisitions',
        'admin.insp.tab_free': 'Free Supply Campaigns',
        'admin.insp.table_sub': 'Read-only live operational snapshot for technical support',
        'admin.insp.col_stock_min': 'Stock / Min',
        'admin.insp.col_cashier': 'Cashier',
        'admin.insp.col_claims': 'Claims',
        'admin.insp.empty_title': 'No operational records yet',
        'admin.insp.empty_desc':
            'Once Head or Staff record activity in this module, read-only diagnostic rows will appear here.',
        'admin.insp.item_label': 'records',
        'admin.insp.search_label': 'Search Records',
        'admin.insp.search_placeholder': 'Search SKU, receipt, reference, campaign, or name...',
        'admin.insp.status_filter': 'Status Filter',
        'admin.insp.all_statuses': 'All Statuses',
        'admin.insp.status_low_stock': 'Low Stock',
        'admin.insp.status_out_of_stock': 'Out of Stock',
        'admin.insp.view_details': 'Inspect Record',
        'admin.insp.modal_title': 'Read-Only Operational Record Details',
        'admin.insp.modal_items': 'Line Items',
        'admin.insp.modal_no_items': 'No line items recorded.',
        'admin.insp.empty_filter_title': 'No matching inspection records',
        'admin.insp.empty_filter_desc': 'Try clearing your search keyword or status filter.',

        // Profile & Password Settings
        'settings.profile.card_title': 'Profile Information',
        'settings.profile.card_sub': 'Update your account display name, email, and avatar',
        'settings.profile.name_placeholder': 'Enter your full name',
        'settings.profile.avatar_label': 'Profile Avatar',
        'settings.profile.new_avatar': 'New Avatar',
        'settings.profile.save_btn': 'Save Profile',
        'settings.profile.confirm_title': 'Save Profile Changes?',
        'settings.profile.confirm_email_msg':
            'Changing your email address will require re-verifying your new email before continuing.',
        'settings.profile.confirm_msg': 'Apply these updates to your account profile information?',

        'settings.pw.card_title': 'Security & Password Update',
        'settings.pw.card_sub': 'Choose a strong password that satisfies all security rules',
        'settings.pw.current_placeholder': 'Enter your current password',
        'settings.pw.new_placeholder': 'Enter a strong new password',
        'settings.pw.confirm_label': 'Confirm New Password',
        'settings.pw.submit_btn': 'Update Password',
        'settings.pw.confirm_title': 'Update Account Password?',
        'settings.pw.confirm_msg':
            'Your current password will be replaced with your new password immediately.',

        // Help Center
        'help.badge': '{role} Workspace Guide',
        'help.hero_title': 'Operational Documentation & Quick Workflows',
        'help.hero_sub':
            'Browse step-by-step instructions tailored to your assigned role and modules.',
        'help.search_label': 'Search Documentation',
        'help.search_placeholder': 'Search topic, POS, PIN, backup...',
        'help.sync_msg': 'Syncing documentation results...',
        'help.staff_perms_title': 'Your Active Staff Module Permissions',
        'help.open_module': 'Open Module',
        'help.empty_title': 'No documentation matches "{query}"',
        'help.empty_desc':
            'Try a broader keyword like POS, barcode, requisition, backup, or clear the search filter.',
        'help.tips_title': 'Interface & Productivity Tips',
        'help.tip_1': 'Fields marked with a red asterisk (*) are required before submitting.',
        'help.tip_2': 'Live character counters (x/x) show how close you are to each field limit.',
        'help.tip_3':
            'Use the floating << / >> button on the upper-right edge of the sidebar to collapse or expand navigation.',
        'help.tip_4':
            'Export CSV or use Print / Save PDF on supported reports, receipts, and issuance slips.',
        'help.tip_5':
            'Press Ctrl + K (or ⌘K) anywhere to launch Global Search and jump straight to modules or records.',
        'help.tip_6':
            'Use the Navbar switches anytime to change between Light, Dark, or System theme and English or Filipino.',
    },
    fil: {
        // Audit Trail
        'admin.audit.all_modules': 'Lahat ng Module',
        'admin.audit.search_label': 'Maghanap sa Audit Logs',
        'admin.audit.search_placeholder': 'Hanapin ang aksyon, deskripsyon, o IP...',
        'admin.audit.module_filter': 'Filter ng Module',
        'admin.audit.module_search': 'Maghanap ng module...',
        'admin.audit.table_title': 'Hindi Nababagong Tala ng Aktibidad',
        'admin.audit.table_sub':
            'Kronolohikal na tala ng audit sa buong sistema at lahat ng tungkulín',
        'admin.audit.col_timestamp': 'Petsa at Oras',
        'admin.audit.col_actor': 'Gumawa',
        'admin.audit.col_module_action': 'Module / Aksyon',
        'admin.audit.col_desc': 'Deskripsyon',
        'admin.audit.col_ip': 'IP',
        'admin.audit.empty_match_title': 'Walang tugmang audit entry',
        'admin.audit.empty_match_desc':
            'Subukang burahin o baguhin ang iyong hinahanap, filter ng module, o petsa.',
        'admin.audit.empty_title': 'Wala pang naitalang audit entry',
        'admin.audit.empty_desc':
            'Awtomatikong lalabas dito ang mga aktibidad sa seguridad at operasyon ng sistema.',
        'admin.audit.item_label': 'mga audit log',
        'admin.audit.role_filter': 'Filter ng Tungkulín',
        'admin.audit.all_roles': 'Lahat ng Tungkulín',
        'admin.audit.actor_filter': 'Filter ng Gumawa',
        'admin.audit.all_actors': 'Lahat ng Gumawa',
        'admin.audit.actor_search': 'Maghanap ng user...',
        'admin.audit.system_role': 'Sistema (Awtomatiko)',
        'admin.audit.export_csv': 'I-export ang CSV',
        'admin.audit.confirm_export_title': 'I-export ang Audit Logs sa CSV?',
        'admin.audit.confirm_export_msg':
            'I-download bilang CSV file ang mga kasalukuyang naka-filter na tala ng audit trail?',
        'admin.audit.confirm_export_btn': 'I-download ang CSV',
        'admin.audit.export_records_detail': 'Tugmang Tala',
        'admin.audit.archive_prune_btn': 'I-archive at Linisin ang Paso',
        'admin.audit.archive_modal_title': 'I-archive at Linisin ang Pasong Audit Logs',
        'admin.audit.archive_modal_sub':
            'I-export muna ang mga lumang tala sa SHA-256 verified CSV bago linisin sa database.',
        'admin.audit.archive_guard_notice':
            'Para sa seguridad ng audit trail, hindi kailanman mabubura ang mga log na mas bago sa retention window (minimum 90 araw). Ia-archive at ive-verify muna ang SHA-256 sa disk at itatala ang aksyong ito.',
        'admin.audit.retention_label': 'Patakaran sa Retention',
        'admin.audit.cutoff_label': 'Petsa ng Cutoff',
        'admin.audit.expired_ready_label': 'Pasong Tala',
        'admin.audit.type_archive_label': 'I-type ang ARCHIVE para kumpirmahin',
        'admin.audit.admin_password_label': 'Kumpirmahin ang Password ng Admin',
        'admin.audit.admin_password_placeholder': 'Ilagay ang kasalukuyang Admin password',
        'admin.audit.archive_submit_btn': 'I-verify, I-archive at Linisin',
        'admin.audit.archiving_btn': 'Ina-archive at Nililinis...',
        'admin.audit.archives_card_title': 'Mga Beripikadong Archive ng Audit Trail (SHA-256)',
        'admin.audit.archives_card_sub':
            'Mga CSV archive na ginawa bago linisin ang pasong audit logs',
        'admin.audit.archives_empty_title': 'Wala Pang Audit Archive',
        'admin.audit.archives_empty_desc':
            'Kapag nai-archive at nalinis na ang mga lumang audit logs, dito makikita ang kanilang SHA-256 verified CSV snapshots.',
        'admin.audit.download_archive': 'I-download ang Beripikadong CSV',
        'admin.audit.inspect_action': 'Suriin ang Detalye',
        'admin.audit.modal_title': 'Metadata ng Audit Entry',
        'admin.audit.modal_target': 'Target na Tala',
        'admin.audit.modal_agent': 'User Agent',
        'admin.audit.modal_props': 'Mga Detalye ng Pangyayari (JSON)',
        'admin.audit.modal_no_props':
            'Walang karagdagang metadata na naitala para sa entry na ito.',

        // Database Backups
        'admin.bak.banner_prefix': 'Ang mga snapshot ay ginagawa gamit ang',
        'admin.bak.banner_suffix':
            'at bineberipika gamit ang SHA-256 checksum bago payagan ang anumang restore.',
        'admin.bak.generating': 'Ginagawa ang Dump...',
        'admin.bak.create_btn': 'Gumawa ng Database Backup',
        'admin.bak.restore_title': 'Kumpirmahin ang Database Restore:',
        'admin.bak.restore_desc_prefix':
            'Papalitan nito ang kasalukuyang MariaDB database ng napiling beripikadong snapshot. I-type ang',
        'admin.bak.restore_desc_suffix': 'upang magpatuloy.',
        'admin.bak.type_restore_label': 'I-type ang RESTORE upang Kumpirmahin',
        'admin.bak.type_restore_placeholder': 'I-type ang RESTORE',
        'admin.bak.restoring': 'Nire-restore...',
        'admin.bak.execute_btn': 'Isagawa ang Restore',
        'admin.bak.table_title': 'Mga Nakaimbak na MariaDB Snapshot',
        'admin.bak.table_sub': 'Mag-download, suriin ang SHA-256, o mag-restore ng database backup',
        'admin.bak.col_filename': 'Pangalan ng File',
        'admin.bak.col_size': 'Laki',
        'admin.bak.col_created': 'Ginawa Noong',
        'admin.bak.col_integrity': 'Integridad',
        'admin.bak.verified': 'Beripikado',
        'admin.bak.sha_verified': 'SHA-256 Beripikado',
        'admin.bak.unverified': 'Hindi Beripikado',
        'admin.bak.checksum_error': 'Nawawala / Mali ang Checksum',
        'admin.bak.download_action': 'I-download ang Snapshot',
        'admin.bak.restore_action': 'I-restore ang Database',
        'admin.bak.delete_action': 'Burahin ang Backup',
        'admin.bak.empty_title': 'Wala pang nakaimbak na database backup',
        'admin.bak.empty_desc':
            'Gumawa ng iyong unang SHA-256 verified na MariaDB snapshot upang ligtas na makapag-recover anumang oras.',
        'admin.bak.item_label': 'mga backup',
        'admin.bak.confirm_dl_title': 'I-download ang Database Backup File?',
        'admin.bak.confirm_dl_msg': 'I-download ang MariaDB SQL snapshot na ito sa iyong computer.',
        'admin.bak.confirm_create_title': 'Gumawa ng Database Backup Snapshot?',
        'admin.bak.confirm_create_msg':
            'Bumuo ng bagong SHA-256 verified na MariaDB dump snapshot ngayon?',
        'admin.bak.confirm_create_btn': 'Gumawa ng Backup',
        'admin.bak.confirm_restore_title': 'Isagawa ang Buong Database Restore?',
        'admin.bak.confirm_restore_msg':
            'BABALA: Permanenteng papalitan nito ang live na MariaDB database ng napiling backup.',
        'admin.bak.backup_file': 'Backup File',
        'admin.bak.confirm_del_title': 'Tuluyang Burahin ang Backup File?',
        'admin.bak.confirm_del_msg':
            'Permanenteng buburahin sa disk ang snapshot na ito at ang checksum file nito.',
        'admin.bak.upload_btn': 'Mag-upload ng .SQL Backup',
        'admin.bak.uploading': 'Ina-upload...',
        'admin.bak.upload_label': 'Pumili ng .SQL File (Max 50MB)',
        'admin.bak.upload_hint':
            'Awtomatikong bibigyan ng SHA-256 checksum ang in-upload na backup para ligtas i-restore.',
        'admin.bak.confirm_upload_title': 'Mag-upload ng External na SQL Backup?',
        'admin.bak.confirm_upload_msg':
            'Iimbak ang .sql file na ito sa backup directory ng server na may SHA-256 checksum?',
        'admin.bak.auto_backup_note':
            'Araw-araw na awtomatikong backup tuwing 02:00 (pinapanatili ang huling 7 auto-snapshot).',

        // Recycle Bin
        'admin.bin.all_types': 'Lahat ng Uri ng Tala',
        'admin.bin.filter_label': 'Filter ng Uri ng Tala',
        'admin.bin.filter_search': 'Maghanap ng uri ng tala...',
        'admin.bin.retention_note': 'Patakaran sa auto-purge retention:',
        'admin.bin.purge_expired_btn': 'Burahin ang mga Paso Ngayon',
        'admin.bin.table_title': 'Mga Naka-archive at Soft-Deleted na Tala',
        'admin.bin.table_sub': 'Ibalik ang mga tala sa aktibong listahan o tuluyang burahin',
        'admin.bin.item_selected': 'naka-archive na tala',
        'admin.bin.item_label': 'mga naka-archive na tala',
        'admin.bin.restore_selected': 'Ibalik ang Napili',
        'admin.bin.purge_selected': 'Tuluyang Burahin ang Napili',
        'admin.bin.select_all_aria': 'Piliin lahat ng tala sa pahinang ito',
        'admin.bin.col_record': 'Tala',
        'admin.bin.col_deleted': 'Binura Noong',
        'admin.bin.col_purge': 'Nakatakdang Purge',
        'admin.bin.restore_action': 'Ibalik ang Tala',
        'admin.bin.purge_action': 'Tuluyang Burahin',
        'admin.bin.empty_filtered_title': 'Walang naka-archive na tala para sa uring ito',
        'admin.bin.empty_filtered_desc':
            'Bumalik sa Lahat ng Uri ng Tala upang makita ang mga naka-archive sa ibang module.',
        'admin.bin.empty_title': 'Malinis ang Recycle Bin',
        'admin.bin.empty_desc':
            'Lalabas dito ang mga naka-archive na produkto, estudyante, departamento, at account bago ang auto-purge.',
        'admin.bin.show_all_types': 'Ipakita Lahat ng Uri',
        'admin.bin.confirm_bulk_restore_title': 'Ibalik ang mga Napiling Tala?',
        'admin.bin.confirm_bulk_restore_msg':
            'Ibabalik sa mga aktibong talahanayan ang lahat ng napiling naka-archive na tala.',
        'admin.bin.confirm_bulk_restore_btn': 'Ibalik ang {count} Tala',
        'admin.bin.confirm_bulk_purge_title': 'Tuluyang Burahin ang mga Napiling Tala?',
        'admin.bin.confirm_bulk_purge_msg':
            'BABALA: Permanenteng buburahin ang mga napiling tala at hindi na maibabalik.',
        'admin.bin.confirm_bulk_purge_btn': 'Burahin ang {count} Tala',
        'admin.bin.confirm_restore_title': 'Ibalik ang Naka-archive na Tala?',
        'admin.bin.confirm_restore_msg':
            'Ibabalik ang talang ito sa mga aktibong talahanayan ng sistema.',
        'admin.bin.confirm_purge_title': 'Tuluyang Burahin ang Tala?',
        'admin.bin.confirm_purge_msg':
            'Permanenteng buburahin ang talang ito sa database at hindi na maaaring bawiin.',
        'admin.bin.confirm_expired_title': 'Burahin Lahat ng Pasong Tala sa Recycle Bin?',
        'admin.bin.confirm_expired_msg':
            'Permanenteng buburahin ang mga talang lampas na sa {days}-araw na retention policy.',
        'admin.bin.confirm_expired_btn': 'Patakbuhin ang Purge',
        'admin.bin.search_label': 'Maghanap sa Naka-archive',
        'admin.bin.search_placeholder': 'Hanapin ang pangalan, SKU, student number, o ID...',
        'admin.bin.total_badge': '{count} kabuuang naka-archive na tala',
        'admin.bin.capped_notice':
            'Ipinapakita ang huling {shown} sa {total} tugmang tala — mag-search para makita ang mas luma.',

        // Support Inspection
        'admin.insp.readonly_prefix': 'Read-Only Mode:',
        'admin.insp.readonly_body':
            'Pinapayagan ng view na ito ang System Admin na magsuri ng mga datos na iniulat ng Head o Staff nang hindi binabago ang live na imbentaryo, POS, o requisition.',
        'admin.insp.tab_inventory': 'Katalogo ng Imbentaryo',
        'admin.insp.tab_pos': 'Mga Benta sa POS',
        'admin.insp.tab_requisitions': 'Mga Requisition',
        'admin.insp.tab_free': 'Mga Libreng Kampanya',
        'admin.insp.table_sub': 'Read-only na live operational view para sa teknikal na suporta',
        'admin.insp.col_stock_min': 'Stock / Min',
        'admin.insp.col_cashier': 'Cashier',
        'admin.insp.col_claims': 'Mga Claim',
        'admin.insp.empty_title': 'Wala pang operational record',
        'admin.insp.empty_desc':
            'Kapag nagtala na ang Head o Staff sa module na ito, lalabas dito ang read-only na listahan.',
        'admin.insp.item_label': 'mga tala',
        'admin.insp.search_label': 'Maghanap ng Tala',
        'admin.insp.search_placeholder':
            'Hanapin ang SKU, resibo, reference, kampanya, o pangalan...',
        'admin.insp.status_filter': 'Filter ng Estado',
        'admin.insp.all_statuses': 'Lahat ng Estado',
        'admin.insp.status_low_stock': 'Mababang Stock',
        'admin.insp.status_out_of_stock': 'Ubos na ang Stock',
        'admin.insp.view_details': 'Suriin ang Tala',
        'admin.insp.modal_title': 'Read-Only na Detalye ng Tala',
        'admin.insp.modal_items': 'Mga Kasamang Item',
        'admin.insp.modal_no_items': 'Walang nakatalang item.',
        'admin.insp.empty_filter_title': 'Walang tugmang tala sa inspeksyon',
        'admin.insp.empty_filter_desc': 'Subukang burahin ang iyong hinahanap o filter ng estado.',

        // Profile & Password Settings
        'settings.profile.card_title': 'Impormasyon ng Profile',
        'settings.profile.card_sub': 'I-update ang iyong pangalan, email address, at avatar',
        'settings.profile.name_placeholder': 'Ilagay ang iyong buong pangalan',
        'settings.profile.avatar_label': 'Larawan ng Profile (Avatar)',
        'settings.profile.new_avatar': 'Bagong Avatar',
        'settings.profile.save_btn': 'I-save ang Profile',
        'settings.profile.confirm_title': 'I-save ang Pagbabago sa Profile?',
        'settings.profile.confirm_email_msg':
            'Kakailanganing beripikahin muli ang iyong bagong email bago magpatuloy kung papalitan mo ito.',
        'settings.profile.confirm_msg': 'Ilapat ang mga pagbabagong ito sa iyong account profile?',

        'settings.pw.card_title': 'Seguridad at Pagpapalit ng Password',
        'settings.pw.card_sub':
            'Pumili ng malakas na password na tumutugon sa lahat ng patakaran sa seguridad',
        'settings.pw.current_placeholder': 'Ilagay ang kasalukuyang password',
        'settings.pw.new_placeholder': 'Ilagay ang bagong malakas na password',
        'settings.pw.confirm_label': 'Kumpirmahin ang Bagong Password',
        'settings.pw.submit_btn': 'I-update ang Password',
        'settings.pw.confirm_title': 'I-update ang Password ng Account?',
        'settings.pw.confirm_msg':
            'Agad na papalitan ng iyong bagong password ang kasalukuyang password.',

        // Help Center
        'help.badge': 'Gabay ng {role}',
        'help.hero_title': 'Dokumentasyon ng Operasyon at Mabilisang Proseso',
        'help.hero_sub':
            'Magbasa ng step-by-step na gabay na nakaayon sa iyong nakatalagang tungkulín at module.',
        'help.search_label': 'Maghanap sa Dokumentasyon',
        'help.search_placeholder': 'Maghanap ng paksa, POS, PIN, backup...',
        'help.sync_msg': 'Sinisync ang resulta ng dokumentasyon...',
        'help.staff_perms_title': 'Mga Aktibo Mong Pahintulot sa Module',
        'help.open_module': 'Buksan ang Module',
        'help.empty_title': 'Walang paksang tugma sa "{query}"',
        'help.empty_desc':
            'Subukan ang mas malawak na salita tulad ng POS, barcode, requisition, backup, o burahin ang hanap.',
        'help.tips_title': 'Mga Tip sa Interface at Produktibidad',
        'help.tip_1': 'Ang mga field na may pulang asterisk (*) ay kinakailangan bago magsumite.',
        'help.tip_2':
            'Ipinapakita ng live character counter (x/x) kung malapit ka na sa limit ng bawat field.',
        'help.tip_3':
            'Gamitin ang floating << / >> button sa kanang itaas ng sidebar upang paliitin o palawakin ito.',
        'help.tip_4':
            'Mag-export ng CSV o gumamit ng Print / Save PDF sa mga ulat, resibo, at issuance slip.',
        'help.tip_5':
            'Pindutin ang Ctrl + K (o ⌘K) kahit saan upang buksan ang Global Search at pumunta agad sa mga module o tala.',
        'help.tip_6':
            'Gamitin ang mga switch sa Navbar anumang oras para magpalit ng Light/Dark/System theme at English/Filipino.',
    },
};
