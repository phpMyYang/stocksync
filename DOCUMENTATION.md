# StockSync v2.2 — Complete Technical & Operational System Documentation

This document is the authoritative technical, architectural, and operational reference for **StockSync v2.2** — a full-stack, UUID-backed **School Supplies Inventory, Point of Sale (POS), Department Requisition, and Free Student Supplies Distribution System**.

---

## Table of Contents

1. [System Overview & Architecture](#1-system-overview--architecture)
2. [Roles, RBAC & Dynamic Staff Permission Matrix](#2-roles-rbac--dynamic-staff-permission-matrix)
3. [Functional Modules & Business Workflows](#3-functional-modules--business-workflows)
4. [Database Schema, Indexes & Enums](#4-database-schema-indexes--enums)
5. [Complete Route & Endpoint Reference](#5-complete-route--endpoint-reference)
6. [Frontend Architecture, UI/UX & Localization](#6-frontend-architecture-uiux--localization)
7. [Real-Time WebSockets & Notification Center](#7-real-time-websockets--notification-center)
8. [Security Architecture & Data Privacy Compliance](#8-security-architecture--data-privacy-compliance)
9. [CSV Templates, Background Jobs & Scheduled Tasks](#9-csv-templates-background-jobs--scheduled-tasks)
10. [Environment Configuration & Docker Infrastructure](#10-environment-configuration--docker-infrastructure)
11. [Deployment, Upgrade SOP & Troubleshooting](#11-deployment-upgrade-sop--troubleshooting)
12. [Automated Test Suite & Git Workflow](#12-automated-test-suite--git-workflow)

---

## 1. System Overview & Architecture

StockSync is built as a **modern monolithic SPA** powered by **Laravel 12**, **Inertia.js 3**, **React 19**, **Tailwind CSS v4**, **MariaDB 11**, and **Laravel Reverb**, fully containerized with Docker Compose.

### Architectural Layers

```text
Browser (React 19 + Inertia.js + Echo + Tailwind v4)
        │
        ├── HTTP/HTTPS ──▶ Nginx (Static Assets / Gzip / Upload Hardening)
        │                       └──▶ PHP 8.5.12 FPM (OPcache + JIT)
        │                               ├── Middleware (SecurityHeaders, Maintenance, RBAC, Staff Matrix, Rate Limits)
        │                               ├── Controllers (Public / Auth / Admin / Head / Staff)
        │                               ├── FormRequests (Input Validation)
        │                               ├── Actions (Transactional Domain Mutations)
        │                               ├── Services (Ledger, PIN, Quota, Analytics, Exports, Backups, Search)
        │                               └── Eloquent Models (Strict UUIDs) ──▶ MariaDB 11
        │
        └── WebSockets (/app, /apps) ──▶ Laravel Reverb (:8080)
                                              ▲
                                              │ Internal Docker HTTP (reverb:8080)
                                    PHP App / Queue Worker / Scheduler
```

### Core Engineering Principles

- **Strict UUID Primary & Foreign Keys:** Every domain entity (including `users` and `personal_access_tokens`) uses UUIDs to prevent predictable ID enumeration.
- **Strict Eloquent Safety:** `Model::shouldBeStrict(! app()->isProduction())` prevents lazy-loading N+1 queries, silently discarded attributes, and invalid attribute reads during development and testing.
- **Single-Responsibility Actions & Services:**
    - `app/Actions/` isolates critical transactional workflows (`Inventory`, `Pos`, `Requisition`, `FreeSupplies`, `Staff`).
    - `app/Services/` provides reusable domain engines (`StockLedgerService`, `DepartmentPinService`, `DepartmentQuotaService`, `FreeSupplyProgressService`, `AnalyticsService`, `ReportExportService`, `DatabaseBackupService`, `AuditArchiveService`, `RecycleBinService`, `SystemHealthService`, `NotificationCenterService`, `GlobalSearchService`, `RealtimeBroadcaster`).
- **Concurrency-Safe Ledger:** All inventory changes pass through `StockLedgerService::record()` inside a database transaction with row-level pessimistic locking (`lockForUpdate()`), enforcing `balance_before → balance_after` integrity and blocking negative stock.
- **Standardized Timezone:** All containers, PHP, MariaDB, scheduled tasks, and date helpers (`App\Support\PhDate`) run on **`Asia/Manila` (UTC+8)**.

---

## 2. Roles, RBAC & Dynamic Staff Permission Matrix

StockSync enforces strict separation of duties through `EnsureUserHasRole`, `EnsureUserIsActive`, `EnsureStaffHasPermission`, and `UserPolicy`. Any cross-role access returns HTTP `403`.

### Role Matrix

| Role                | Enum    | Workspace Prefix    | Scope & Restrictions                                                                                                                                                                                                                                                                                                                                                      |
| ------------------- | ------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **System Admin**    | `admin` | `/admin/*`          | Technical governance, system health, Maintenance Mode, Core Accounts (`admin` / `head` only), branding & security settings, School Year rollover, immutable audit logs & archives, SHA-256 backups/restore, Central Recycle Bin, and Read-Only Support Inspection. Blocked from operating daily POS/inventory counters and from mutating `staff` accounts (`UserPolicy`). |
| **Operations Head** | `head`  | `/head/*`           | Master inventory catalog, categories, suppliers, barcode labels, stock ledger & adjustment approvals, POS shift verification & Override PIN, department management & PIN rotation, requisition reviews, student masterlist & CSV imports, free supply campaigns, staff account & permission management, operational activity logs, and executive reports.                 |
| **Counter Staff**   | `staff` | `/staff/*`          | Frontline counter operator strictly limited to modules enabled by the Operations Head in `staff_module_permissions`, plus personal Dashboard, Shift/Receipt Logs, and Quick Guide.                                                                                                                                                                                        |
| **Department Rep**  | Public  | `/request-supplies` | Unauthenticated school department representative verified via rotating 6-digit Department Access PIN (and Cloudflare Turnstile when enabled) to submit requisitions and track status by reference number.                                                                                                                                                                 |

### Dynamic Staff Permission Matrix (`staff_module_permissions`)

| Flag                            | Middleware Enforcement                           | Granted Capabilities                                                                                                     |
| ------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `can_access_pos`                | `staff.permission:can_access_pos`                | Open/close POS shifts, barcode checkout, print receipts, void via Head Override PIN or void request.                     |
| `can_stock_in`                  | `staff.permission:can_stock_in`                  | Receive supplier deliveries (updating stock + optional `cost_price`) and submit adjustment requests.                     |
| `can_encode_dept_requisitions`  | `staff.permission:can_encode_dept_requisitions`  | Encode walk-in department supply requisitions on behalf of visiting department staff.                                    |
| `can_release_dept_requisitions` | `staff.permission:can_release_dept_requisitions` | Release approved department requisitions verified via Department PIN or Digital Signature Pad, and print Issuance Slips. |
| `can_release_free_supplies`     | `staff.permission:can_release_free_supplies`     | Look up active school-year students and issue partial/full free supply kits with digital signatures and Claim Slips.     |

### Active Account & Session Enforcement (`EnsureUserIsActive`)

- Whenever an authenticated user is deactivated (`is_active = false`) or soft-deleted (`trashed()`), `EnsureUserIsActive` immediately logs `auth.session_revoked_inactive`, destroys the web session (or returns `403 JSON` for API calls), and redirects to `/login`.
- Deactivation/archiving also broadcasts `ForceUserLogoutEvent` via Reverb so open browser tabs are signed out in real time.

---

## 3. Functional Modules & Business Workflows

### 3.1 Public Landing & PIN-Protected Department Portal

- **Landing Page (`/`):** Pulls live branding (`school_name`, `school_logo`), contact info (`school_address`, `school_mobile`, `school_telephone`, `school_email`), and social links (`social_facebook`, `social_instagram`, `social_whatsapp`) from `system_settings`. Unconfigured contact fields are cleanly omitted.
- **Department Portal (`/request-supplies`):**
    1. Representative selects an active Department, enters the **6-digit Department Access PIN**, requester name, purpose, and desired `office_supply` items.
    2. `DepartmentPinService::verifyOrFail()` enforces:
        - Active department status
        - Lockout window (`pin_locked_until`, default 15 mins after 5 failed attempts; min configurable: 3 attempts / 1 min)
        - PIN expiry (`pin_expires_at`, default 90 days; min configurable: 7 days)
        - On lockout, logs the event and fires a real-time alert to the Operations Head.
    3. `CreateRequisitionAction` persists the `Requisition` (`status = pending`) and `RequisitionItem` rows with a unique `reference_number`.
    4. Status Tracking: `GET /request-supplies?ref=<REFERENCE>` displays live approval/release progress (rate-limited at 30 lookups/min per IP).

### 3.2 System Administrator Workspace (`/admin/*`)

- **System Health & Maintenance (`/admin/dashboard`):**
    - `SystemHealthService::collect()` inspects MariaDB connectivity/size, disk usage, active sessions, queued/failed jobs, and log size.
    - **Maintenance Mode:** Toggle updates `system_settings` and broadcasts `MaintenanceStatusUpdatedEvent` on public channel `system.status`. `CheckMaintenanceMode` returns HTTP `503` to non-admins while keeping `/up`, `/login`, password reset, email verification, and Admin accounts accessible.
    - **Utilities:** Clear caches, clear logs, force-logout all non-admin sessions, and retry/delete/flush failed queue jobs.
- **Core Accounts (`/admin/accounts`):** Manage `admin` and `head` accounts (create, edit, toggle active status, reset password, soft-delete).
- **Settings & School Year Rollover (`/admin/settings`):**
    - Manage branding, school logo upload/removal, contacts, socials, portal PIN policies, and recycle bin retention days.
    - School Year management: create, update, activate (switches active SY cleanly), archive/unarchive, and soft-delete.
- **Audit Logs & Verified Archives (`/admin/audit-logs`):**
    - Filterable across all modules, roles, actions, users, and date ranges; supports sanitized CSV export.
    - **Archive & Prune (`AuditArchiveService`):** Requires password confirmation. Enforces a hard minimum retention floor of **90 days** (`MIN_RETENTION_DAYS = 90`, default `365`). Exports expired logs to `storage/app/audit-archives/audit_archive_*.csv` with a companion `.sha256` checksum before pruning rows, and verifies archive integrity (`verified`, `tampered`, or `missing_checksum`) on listing.
- **Database Backups & Restore (`/admin/backups`):**
    - `DatabaseBackupService` uses `mariadb-dump` / `mysqldump` (`--skip-ssl --single-transaction --routines --triggers`) to create `.sql` dumps in `storage/app/backups/` paired with `.sha256` integrity checksums.
    - Uploaded `.sql` backups are validated for `.sql` extension, non-empty content, and magic-byte rejection of executables/binaries/archives/images (`ELF`, `MZ`, `PK`, `PNG`, `JPG`, etc.).
- **Central Recycle Bin (`/admin/recycle-bin`):**
    - `RecycleBinService` manages soft-deleted records across **8 models**: `user`, `school_year`, `category`, `supplier`, `product`, `department`, `student`, and `campaign`.
    - Supports single/bulk restore, single/bulk force delete, and manual trigger for expired retention purging.
- **Read-Only Support Inspection (`/admin/inspection`):**
    - Paginated, searchable, read-only inspection across 4 tabs: `inventory`, `pos`, `requisitions`, and `free_supplies`.

### 3.3 Inventory Management & Stock Card Ledger

- **Product Types (`ProductType`):**
    - `school_supply_sale` — Sold at POS counter.
    - `office_supply` — Available for Department Requisitions.
    - `free_student_kit` — Assigned to Free Student Supply Campaigns.
- **Catalog & Barcodes (`/head/inventory/products`, `/head/inventory/barcodes`):** Full CRUD, bulk archiving, product image uploads, and client-side printable **Code128B** barcode sheets (`BarcodeSvg.jsx`).
- **Stock-In (`RecordStockInAction`):** Logs `stock_in` movements, increments stock atomically, and updates `products.cost_price` when `unit_cost` is provided.
- **Stock Adjustments (`SubmitStockAdjustmentAction` & `ReviewStockAdjustmentAction`):**
    - Types: `damaged`, `expired`, `missing`, `audit_variance` (supports positive or negative deltas).
    - Staff requests enter as `pending`; Operations Head reviews (`approved` / `rejected`) with remarks. Approved adjustments immediately post `adjustment_in` or `adjustment_out` to `stock_movements`.
- **Low-Stock Alerts:** Whenever `StockLedgerService::record()` processes a deduction (`quantityChange < 0`) leaving `stock_quantity <= min_stock_level`, it dispatches a real-time `stock.low` alert to the Operations Head.

### 3.4 Point of Sale (POS), Shifts & Void Oversight

- **Open Shift (`OpenPosShiftAction`):** Staff declares `opening_cash` float; system creates a `PosShift` (`status = open`) tied to the active School Year.
- **Checkout (`ProcessPosSaleAction`):**
    - Validates open shift, active `school_supply_sale` products, sufficient stock, and `amount_tendered >= total_amount`.
    - Deducts stock via `StockLedgerService` (`pos_sale`), increments shift `expected_cash`, records `PosSale` + `PosSaleItem`, and renders printable thermal/A4 receipts (`ReceiptModal.jsx`).
- **Voiding (`VoidPosSaleAction` & `ReviewPosVoidRequestAction`):**
    - **Method A — Immediate Head Override PIN (`executeWithOverridePin`):**
        - Protected by dual-scope `RateLimiter`: **5 failed attempts per Staff+IP** and **10 failed attempts per target Head** (300-second cooldown), with full audit logging (`override_pin_failed`, `override_pin_locked`).
        - Immediately voids sale (`status = voided`), restores stock (`pos_void_return`), and recalculates shift `expected_cash`.
    - **Method B — Approval Queue (`PosVoidRequest`):**
        - Staff submits a void request with reason; alerts Operations Head in real time.
        - Head approves or rejects in `/head/pos`. Approval executes `performVoid()`.
    - **Verified Shift Lock:** Receipts belonging to a `verified` shift cannot be voided.
- **Close Shift (`ClosePosShiftAction`):**
    - **Pending-Void Guard:** Blocks shift closure if any `PosVoidRequest` on that shift is still `pending`.
    - Records `declared_cash`, computes `variance = declared_cash - expected_cash`, and sets `status = closed`.
- **Remittance Verification (`VerifyPosShiftAction`):** Operations Head reviews closed shifts and marks them `verified`, permanently locking shift receipts.

### 3.5 Department Requisitions Lifecycle

1. **Creation (`CreateRequisitionAction`):** Submitted via Public Portal (PIN-verified) or Staff Walk-In encoding (`encoded_by` recorded).
2. **Monthly Quota Tracking (`DepartmentQuotaService`):** Computes monthly departmental spend against optional `departments.monthly_quota`.
3. **Head Review (`ReviewRequisitionAction`):** Head sets per-item `approved_qty` and transitions status to `approved`, `partially_approved`, `ready_for_pickup`, or `rejected`.
4. **Verified Release (`ReleaseRequisitionAction`):**
    - Staff verifies pickup using either **6-digit Department Access PIN** (`DepartmentPinService`) or **Digital Signature Pad** (`SignaturePad.jsx`, stored privately as PNG).
    - Deducts stock via `StockLedgerService` (`department_release`), updates `released_qty`, sets `status = released`, logs `received_by_name` & `pickup_verified_via`, and enables printable **Issuance Slips**.

### 3.6 Student Masterlist & Free Student Supply Campaigns

- **Student Roster (`/head/students`):** Scoped per School Year (`school_year_id`). Enforces unique `(school_year_id, student_number)` and `(school_year_id, lrn)`. Captures `first_name`, `middle_name`, `last_name`, `suffix`, `grade_level`, `strand`, and `section`.
- **Campaign Builder (`/head/free-supplies`):** Defines active-SY campaigns with optional `target_grade_level`, `target_section`, `starts_at`/`ends_at` schedule dates, and bundle items (`quantity_per_student`). `FreeSupplyProgressService` calculates live completion metrics by grade/section.
- **Kit Releasing (`ReleaseStudentKitAction`):**
    - Restricts lookup to active students in the active School Year.
    - Supports **Partial Releases** (`status = partial`), tracking `claimed_qty` vs `required_qty` per item across multiple visits.
    - Captures recipient name and optional Digital Signature (private PNG) and prints official **Claim Slips**.
    - Automatically sets `status = claimed` when all required items are fulfilled, activating the permanent **Double-Claim Lock** backed by database unique constraint `uniq_claim_campaign_student`.

### 3.7 Reports & Analytics Center (`/head/reports`)

`ReportExportService` (`PREVIEW_LIMIT = 500`, `EXPORT_CHUNK_SIZE = 500`) supports 5 reports filtered by `school_year_id`, `date_from`, and `date_to`:

1. `pos` — POS Sales & Revenue Report
2. `inventory` — Master Inventory & Stock Valuation Report
3. `ledger` — Stock Card Movement Ledger Report
4. `requisitions` — Department Requisitions & Issuance Report
5. `free_supplies` — Free Student Supplies Distribution Report

Outputs:

- **Streamed CSV Export:** Chunked streaming download with UTF-8 BOM and `CsvSanitizer` formula neutralization.
- **Print / Save PDF (`PrintableReportSheet.jsx`):** A4 Landscape formatted with official school letterhead, KPI summary strip, repeating table headers, and `Prepared By` / `Reviewed & Noted By` signature blocks.

---

## 4. Database Schema, Indexes & Enums

### Complete Table Reference (29 Active Tables)

#### A. Authentication, Governance & Infrastructure (14 Tables)

| Table                                  | PK      | Key Columns & Unique Constraints                                                                                                                                                        | Soft Deletes |
| -------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `users`                                | UUID    | `name`, `email` (unique), `contact_number`, `password`, `role`, `avatar`, `is_active`, `override_pin`, `email_verified_at`, `email_verification_token`, `email_verification_expires_at` | Yes          |
| `password_reset_tokens`                | `email` | `token`, `created_at`                                                                                                                                                                   | No           |
| `sessions`                             | `id`    | `user_id` (UUID), `ip_address`, `user_agent`, `payload`, `last_activity`                                                                                                                | No           |
| `personal_access_tokens`               | UUID    | `tokenable` (UUID morph), `name`, `token` (unique), `abilities`, `last_used_at`, `expires_at`                                                                                           | No           |
| `staff_module_permissions`             | UUID    | `user_id` (unique FK), `can_access_pos`, `can_release_free_supplies`, `can_release_dept_requisitions`, `can_encode_dept_requisitions`, `can_stock_in`, `updated_by`                     | Yes          |
| `school_years`                         | UUID    | `name` (unique), `starts_at`, `ends_at`, `is_active`, `is_archived`                                                                                                                     | Yes          |
| `system_settings`                      | UUID    | `key` (unique), `value`, `group`, `type`, `updated_by`                                                                                                                                  | Yes          |
| `activity_logs`                        | UUID    | `user_id`, `module`, `action`, `auditable_type`, `auditable_id`, `description`, `properties` (JSON), `ip_address`, `user_agent`                                                         | Yes          |
| `workspace_notifications`              | UUID    | `user_id`, `category`, `tone`, `icon`, `title_key`, `title_params` (JSON), `body_key`, `body_params` (JSON), `href`, `read_at`                                                          | No           |
| `cache` / `cache_locks`                | `key`   | Laravel database cache store                                                                                                                                                            | No           |
| `jobs` / `job_batches` / `failed_jobs` | ID/UUID | Laravel database queue backend                                                                                                                                                          | No           |

#### B. Inventory Core (5 Tables)

| Table               | PK   | Key Columns & Constraints                                                                                                                                                                                                      | Soft Deletes |
| ------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `categories`        | UUID | `name` (unique), `slug` (unique), `description`, `is_active`                                                                                                                                                                   | Yes          |
| `suppliers`         | UUID | `name`, `contact_person`, `email`, `phone`, `address`, `is_active`                                                                                                                                                             | Yes          |
| `products`          | UUID | `category_id` (restrict), `sku` (unique), `barcode` (unique nullable), `name`, `description`, `image_path`, `product_type`, `unit_of_measure`, `cost_price`, `selling_price`, `stock_quantity`, `min_stock_level`, `is_active` | Yes          |
| `stock_movements`   | UUID | `product_id` (restrict), `school_year_id`, `supplier_id`, `performed_by`, `movement_type`, `quantity_change`, `balance_before`, `balance_after`, `unit_cost`, `reference_number`, `reference_type`, `reference_id`, `remarks`  | Yes          |
| `stock_adjustments` | UUID | `reference_number` (unique), `product_id` (restrict), `school_year_id`, `requested_by`, `reviewed_by`, `adjustment_type`, `quantity_delta`, `reason`, `status`, `review_remarks`, `reviewed_at`                                | Yes          |

#### C. Point of Sale (4 Tables)

| Table               | PK   | Key Columns & Constraints                                                                                                                                                                      | Soft Deletes |
| ------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `pos_shifts`        | UUID | `shift_number` (unique), `user_id`, `school_year_id`, `opened_at`, `closed_at`, `opening_cash`, `expected_cash`, `declared_cash`, `variance`, `status`, `verified_by`, `verified_at`, `notes`  | Yes          |
| `pos_sales`         | UUID | `receipt_number` (unique), `pos_shift_id`, `cashier_id`, `school_year_id`, `customer_name`, `subtotal`, `total_amount`, `amount_tendered`, `change_amount`, `status`, `voided_at`, `voided_by` | Yes          |
| `pos_sale_items`    | UUID | `pos_sale_id` (cascade), `product_id` (restrict), `quantity`, `unit_price`, `line_total`                                                                                                       | Yes          |
| `pos_void_requests` | UUID | `pos_sale_id` (restrict), `requested_by`, `approved_by`, `reason`, `status`, `approved_at`                                                                                                     | Yes          |

#### D. Department Requisitions (3 Tables)

| Table               | PK   | Key Columns & Constraints                                                                                                                                                                                                                                      | Soft Deletes |
| ------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `departments`       | UUID | `name` (unique), `code` (unique), `contact_person`, `monthly_quota`, `access_pin_hash`, `pin_expires_at`, `failed_pin_attempts`, `pin_locked_until`, `is_active`                                                                                               | Yes          |
| `requisitions`      | UUID | `reference_number` (unique), `department_id`, `school_year_id`, `requester_name`, `purpose`, `status`, `encoded_by`, `reviewed_by`, `reviewed_at`, `review_remarks`, `released_by`, `released_at`, `received_by_name`, `signature_path`, `pickup_verified_via` | Yes          |
| `requisition_items` | UUID | `requisition_id` (cascade), `product_id` (restrict), `requested_qty`, `approved_qty`, `released_qty`                                                                                                                                                           | Yes          |

#### E. Students & Free Supply Campaigns (5 Tables)

| Table                        | PK   | Key Columns & Constraints                                                                                                                                                                                           | Soft Deletes |
| ---------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `students`                   | UUID | `school_year_id`, `student_number`, `lrn`, `first_name`, `middle_name`, `last_name`, `suffix`, `grade_level`, `strand`, `section`, `is_active`; Unique `(school_year_id, student_number)` & `(school_year_id, lrn)` | Yes          |
| `free_supply_campaigns`      | UUID | `school_year_id`, `name`, `description`, `target_grade_level`, `target_section`, `starts_at`, `ends_at`, `is_active`, `created_by`                                                                                  | Yes          |
| `free_supply_campaign_items` | UUID | `campaign_id` (cascade), `product_id` (restrict), `quantity_per_student`; Unique `(campaign_id, product_id)`                                                                                                        | Yes          |
| `student_claims`             | UUID | `reference_number` (unique), `campaign_id`, `student_id`, `school_year_id`, `status`, `released_by`, `claimed_at`, `received_by_name`, `signature_path`, `remarks`; Unique `(campaign_id, student_id)`              | Yes          |
| `student_claim_items`        | UUID | `student_claim_id` (cascade), `product_id` (restrict), `required_qty`, `claimed_qty`, `released_by`, `last_released_at`; Unique `(student_claim_id, product_id)`                                                    | Yes          |

### Composite Scalability Indexes

In addition to single-column and foreign-key indexes, `2026_12_26_000001_add_scalability_composite_indexes.php` adds:

- `pos_sales`: `idx_sales_status_created (status, created_at)`, `idx_sales_cashier_status_created (cashier_id, status, created_at)`
- `requisitions`: `idx_req_status_released (status, released_at)`
- `student_claims`: `idx_claims_releaser_claimed (released_by, claimed_at)`
- `workspace_notifications`: `idx_notif_read_created (read_at, created_at)`

### Backed PHP Enums (`app/Enums/`)

| Enum Class          | Values                                                                                                                   |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `UserRole`          | `admin`, `head`, `staff`                                                                                                 |
| `ProductType`       | `office_supply`, `school_supply_sale`, `free_student_kit`                                                                |
| `StockMovementType` | `stock_in`, `pos_sale`, `pos_void_return`, `department_release`, `free_student_claim`, `adjustment_in`, `adjustment_out` |
| `AdjustmentType`    | `damaged`, `expired`, `missing`, `audit_variance`                                                                        |
| `AdjustmentStatus`  | `pending`, `approved`, `rejected`                                                                                        |
| `PosShiftStatus`    | `open`, `closed`, `verified`                                                                                             |
| `PosSaleStatus`     | `completed`, `voided`                                                                                                    |
| `RequisitionStatus` | `pending`, `approved`, `partially_approved`, `ready_for_pickup`, `released`, `rejected`                                  |
| `ClaimStatus`       | `unclaimed`, `partial`, `claimed`                                                                                        |

---

## 5. Complete Route & Endpoint Reference

### Public & Authentication Routes (`routes/web.php`, `routes/auth.php`)

| Method         | Path                                                | Middleware                                | Description                                       |
| -------------- | --------------------------------------------------- | ----------------------------------------- | ------------------------------------------------- |
| `GET`          | `/`                                                 | `web`                                     | Public school landing page                        |
| `GET`          | `/up`                                               | Framework                                 | Health check endpoint (bypasses maintenance mode) |
| `GET` / `POST` | `/request-supplies`                                 | `throttle:portal-track` / `portal-submit` | Department Supply Portal & reference tracker      |
| `GET` / `POST` | `/login`                                            | `guest`, `throttle:auth-login`            | User authentication                               |
| `GET` / `POST` | `/forgot-password`                                  | `guest`, `throttle:auth-forgot`           | Password reset request email                      |
| `GET` / `POST` | `/reset-password/{token}`, `/reset-password`        | `guest`, `throttle:auth-reset`            | Password reset execution                          |
| `GET`          | `/verify-email/{id}/{hash}`                         | `throttle:auth-verify`                    | Signed + tokenized email verification             |
| `GET` / `POST` | `/verify-email`, `/email/verification-notification` | `auth`, `throttle:auth-verify-resend`     | Verification notice & resend                      |
| `POST`         | `/logout`                                           | `auth`                                    | Sign out & invalidate session                     |

### Shared Authenticated Routes (`auth`, `verified`, `active`)

| Method         | Path                                                                                | Middleware                                   | Description                                                      |
| -------------- | ----------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------- |
| `GET`          | `/media/avatar`                                                                     | `auth`                                       | Stream authenticated user's private avatar                       |
| `GET`          | `/media/requisitions/{requisition}/signature`                                       | `auth`                                       | Stream private requisition pickup signature (RBAC/owner checked) |
| `GET`          | `/media/claims/{claim}/signature`                                                   | `auth`                                       | Stream private student kit claim signature (RBAC/owner checked)  |
| `GET` / `POST` | `/settings/profile`                                                                 | `throttle:profile-update` (POST)             | Edit profile, contact number, avatar                             |
| `GET` / `PUT`  | `/settings/password`                                                                | `throttle:account-security` (PUT)            | Update password                                                  |
| `GET`          | `/help-center`                                                                      | `auth`                                       | Role-tailored searchable Help Center                             |
| `GET`          | `/api/search`                                                                       | `throttle:workspace-search`                  | Role- & permission-scoped Global Search                          |
| `GET`          | `/notifications`                                                                    | `auth`                                       | Full-page Notification Center                                    |
| `GET` / `POST` | `/api/notifications`, `/{notification}/read`, `/{notification}/unread`, `/read-all` | `throttle:workspace-notifications` / `-bulk` | Notification Center JSON endpoints                               |

### Admin Routes (`/admin/*`, `role:admin`)

| Module                      | Endpoints                                                                                                                                                                                                                                                   |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard & Maintenance** | `GET /dashboard`, `POST /maintenance`, `POST /maintenance/logout-sessions`, `POST /system/clear-cache`, `POST /system/clear-logs`, `POST /failed-jobs/retry-all`, `POST /failed-jobs/flush`, `POST /failed-jobs/{uuid}/retry`, `DELETE /failed-jobs/{uuid}` |
| **Core Accounts**           | `GET /accounts`, `POST /accounts`, `PUT /accounts/{account}`, `PATCH /accounts/{account}/toggle-status`, `PUT /accounts/{account}/reset-password`, `DELETE /accounts/{account}`                                                                             |
| **Settings & School Years** | `GET /settings`, `POST /settings`, `DELETE /settings/logo`, `POST /school-years`, `PUT /school-years/{schoolYear}`, `PATCH /school-years/{schoolYear}/(activate\|archive\|unarchive)`, `DELETE /school-years/{schoolYear}`                                  |
| **Audit Logs & Archives**   | `GET /audit-logs`, `GET /audit-logs/export-csv` (`heavy-export`), `POST /audit-logs/archive-prune` (`account-security`), `GET /audit-logs/archives/{filename}/download`                                                                                     |
| **Backups**                 | `GET /backups`, `POST /backups` (`admin-backup-ops`), `POST /backups/upload` (`admin-backup-ops`), `GET /backups/{filename}/download`, `POST /backups/{filename}/restore` (`admin-backup-ops`), `DELETE /backups/{filename}`                                |
| **Recycle Bin**             | `GET /recycle-bin`, `POST /recycle-bin/bulk-restore`, `POST /recycle-bin/bulk-purge`, `POST /recycle-bin/{type}/{id}/restore`, `DELETE /recycle-bin/{type}/{id}`, `POST /recycle-bin/purge-expired`                                                         |
| **Support Inspection**      | `GET /inspection`                                                                                                                                                                                                                                           |

### Operations Head Routes (`/head/*`, `role:head`)

| Module                    | Endpoints                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard & Reports**   | `GET /dashboard`, `GET /reports`, `GET /reports/export-csv` (`heavy-export`)                                                                                                                                                                                                                                                                                                                                                                                                                |
| **Staff & Activity Logs** | `GET /staff`, `POST /staff`, `PUT /staff/{staff}`, `PUT /staff/{staff}/permissions`, `PATCH /staff/{staff}/toggle-status`, `PUT /staff/{staff}/reset-password`, `DELETE /staff/{staff}`, `GET /activity-logs`, `GET /activity-logs/export-csv` (`heavy-export`)                                                                                                                                                                                                                             |
| **Inventory**             | `GET/POST /inventory/categories`, `PUT/DELETE /inventory/categories/{category}`, `GET/POST /inventory/suppliers`, `PUT/DELETE /inventory/suppliers/{supplier}`, `GET/POST /inventory/products`, `POST /inventory/products/bulk-archive`, `POST /inventory/products/{product}`, `DELETE /inventory/products/{product}`, `GET /inventory/barcodes`, `GET /inventory/ledger`, `POST /inventory/stock-in`, `GET/POST /inventory/adjustments`, `POST /inventory/adjustments/{adjustment}/review` |
| **POS Oversight**         | `GET /pos`, `POST /pos/shifts/{shift}/verify`, `POST /pos/void-requests/{voidRequest}/review`, `PUT /pos/override-pin` (`account-security`)                                                                                                                                                                                                                                                                                                                                                 |
| **Departments**           | `GET/POST /departments`, `PUT/DELETE /departments/{department}`, `POST /departments/{department}/rotate-pin`, `POST /departments/{department}/unlock-pin`                                                                                                                                                                                                                                                                                                                                   |
| **Requisitions**          | `GET /requisitions`, `POST /requisitions/{requisition}/review`                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Students**              | `GET/POST /students`, `POST /students/bulk-archive`, `PUT/DELETE /students/{student}`, `POST /students/import` (`heavy-import`), `GET /students/template`, `GET /students/export-csv` (`heavy-export`), `GET /students/error-report/{filename}`                                                                                                                                                                                                                                             |
| **Free Supplies**         | `GET/POST /free-supplies`, `PUT/DELETE /free-supplies/{campaign}`, `GET /free-supplies/{campaign}/claims` (`campaign-claims`), `PATCH /free-supplies/{campaign}/toggle`                                                                                                                                                                                                                                                                                                                     |

### Counter Staff Routes (`/staff/*`, `role:staff`)

| Module             | Permission Required                                               | Endpoints                                                                                                                                                                               |
| ------------------ | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workspace Core** | None (Always On)                                                  | `GET /dashboard`, `GET /shifts`, `GET /quick-guide`                                                                                                                                     |
| **Stock-In**       | `can_stock_in`                                                    | `GET /stock-in`, `POST /stock-in/receive`, `POST /stock-in/adjustments`                                                                                                                 |
| **POS Counter**    | `can_access_pos`                                                  | `GET /pos`, `POST /pos/shifts/open`, `POST /pos/shifts/close`, `POST /pos/checkout`, `POST /pos/sales/{sale}/void` (`pos-void`)                                                         |
| **Requisitions**   | `can_release_dept_requisitions` or `can_encode_dept_requisitions` | `GET /requisitions`, `POST /requisitions/walk-in` (`can_encode_dept_requisitions`), `POST /requisitions/{requisition}/release` (`can_release_dept_requisitions`, `requisition-release`) |
| **Free Supplies**  | `can_release_free_supplies`                                       | `GET /free-supplies`, `POST /free-supplies/release`                                                                                                                                     |

---

## 6. Frontend Architecture, UI/UX & Localization

### Vite Bundle Splitting (`vite.config.js`)

Production builds automatically split vendor bundles into dedicated cacheable chunks:

- `react-vendor` (`react`, `react-dom`, `scheduler`)
- `inertia-vendor` (`@inertiajs/*`)
- `ui-vendor` (`lucide-react`, `sileo`)
- `realtime-vendor` (`laravel-echo`, `pusher-js`)
- `locales-vendor` (modular EN/FIL locale files, excluding on-demand Help Center docs)

### Standardized UI Systems (`resources/js/components/ui/`)

- **3-Layer Global Loading System (`GlobalLoadingManager.jsx`, `use-navigation-loading.js`, `Skeleton.jsx`, `InventoryProcessLoader.jsx`):**
    1. Initial boot loader on cold load.
    2. Route-aware skeleton transitions (`WorkspacePageSkeleton` keeps Sidebar/Navbar steady; `PublicPageSkeleton` covers public/auth transitions).
    3. Glass-backdrop `InventoryProcessLoader` overlay on all mutations (`POST`/`PUT`/`PATCH`/`DELETE`), plus a non-blocking _"Syncing..."_ pill on same-page live searches/filters. All loaders use `print:hidden`.
- **Global Confirmation Dialog (`ConfirmationModal.jsx`):** Portal-based (`useConfirm()`) confirmation modal with `emerald`, `amber`, and `rose` tones and structured detail cards replacing native browser dialogs.
- **Form & Table Components:** `FieldLabel` (icons, required indicators, live character counters synced with FormRequests), `PremiumSelect`, `PremiumDatePicker`, `Pagination`, `ActionButtons`, `ErrorBoundary`, and sticky right-pinned table action columns (`ss-sticky-action-th` / `ss-sticky-action-td`).
- **Collapsible Sidebar (`AppLayout.jsx` & `SidebarUserMenu.jsx`):** Smooth `md:w-64 ↔ md:w-[76px]` toggle persisted in `localStorage`, with floating icon tooltips and side-anchored profile dropdown when collapsed.
- **Preferences (`PreferencesContext.jsx`):** Persists **Light / Dark theme** (`resources/css/dark-theme.css`) and **English / Filipino (`en` / `fil`)** language across public, auth, portal, and authenticated pages.
- **Modular Localization (`resources/js/lib/locales/`):** Split into 16 domain modules (`adminCore`, `adminOps`, `adminSettings`, `headCore`, `headInventory`, `headOps`, `headPeople`, `staffPos`, `staffOps`, `staffFree`, `publicAuth`, `publicLanding`, `notifications`, `helpCenterEn`, `helpCenterFil`, `helpCenterStaffDocs`).

---

## 7. Real-Time WebSockets & Notification Center

StockSync runs **Laravel Reverb** (`BROADCAST_CONNECTION=reverb`) with internal Docker server-to-server broadcasting (`REVERB_INTERNAL_HOST=reverb`, `REVERB_INTERNAL_PORT=8080`) so backend PHP processes never suffer hairpin NAT failures behind HTTPS proxies.

### Channels & Events (`routes/channels.php`, `app/Events/`)

| Channel                 | Scope   | Authorization                    | Event / Broadcast Alias                                 | Triggers                                                                                                                                                        |
| ----------------------- | ------- | -------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `head.operations`       | Private | Active `head`                    | `HeadOperationEvent` (`operation.alert`)                | Low/out of stock, POS void requests, shift closures, new department requisitions, department PIN lockouts, staff stock adjustment requests, CSV import results. |
| `staff.user.{userId}`   | Private | Active `staff` (`id === userId`) | `StaffNotificationEvent` (`staff.alert`)                | Void request approvals/rejections, stock adjustment decisions, permission matrix updates, shift verifications.                                                  |
| `user.session.{userId}` | Private | Active user (`id === userId`)    | `ForceUserLogoutEvent` (`session.revoked`)              | Immediate remote logout when Admin/Head deactivates/archives a user or terminates non-admin sessions.                                                           |
| `system.status`         | Public  | Open                             | `MaintenanceStatusUpdatedEvent` (`maintenance.updated`) | Real-time maintenance mode status broadcast to connected clients.                                                                                               |

### Persistent Notification Center

- Eloquent hooks registered by `NotificationCenterService::registerModelHooks()` (`InventoryAndSystemNotificationHooks` and `OperationsNotificationHooks`) persist structured bilingual entries into `workspace_notifications`.
- Accessed via the top-bar `NotificationsBell.jsx` popover or the dedicated `/notifications` page.

---

## 8. Security Architecture & Data Privacy Compliance

### Cryptography & Session Hardening

- **Hashing:** `HASH_DRIVER=argon2id` (`BCRYPT_ROUNDS=12` fallback).
- **Email Verification:** Signed temporary URLs paired with a database-stored single-use `email_verification_token` and `email_verification_expires_at`.
- **Session Security (Production):** `SESSION_DRIVER=database`, `SESSION_ENCRYPT=true`, `SESSION_SECURE_COOKIE=true`, `SESSION_HTTP_ONLY=true`, `SESSION_SAME_SITE=lax`.
- **Error Scrubbing:** `bootstrap/app.php` never flashes `current_password`, `password`, `password_confirmation`, `override_pin`, `override_pin_confirmation`, `access_pin`, or `pin`. Unhandled production `500` errors log a traceable reference ID (`ERR-YYYYMMDD-HHMMSS-XXXX`) and render the sanitized Inertia `ErrorPage`.

### Multi-Bucket Rate Limiting (`AppServiceProvider::configureRateLimiting()`)

| Bucket Name                    | Rate Limit Rule                            | Protected Scope                                      |
| ------------------------------ | ------------------------------------------ | ---------------------------------------------------- |
| `auth-login`                   | 30/min IP + 10/min email+IP                | `POST /login`                                        |
| `auth-forgot`                  | 10/min IP + 3/min email                    | `POST /forgot-password`                              |
| `auth-reset`                   | 10/min IP + 5/min email                    | `POST /reset-password`                               |
| `auth-verify`                  | 6/min ID+IP + 20/min IP                    | `GET /verify-email/{id}/{hash}`                      |
| `auth-verify-resend`           | 3/min user/IP + 10/min IP                  | `POST /email/verification-notification`              |
| `portal-track`                 | 60/min view + 30/min `?ref=` lookup per IP | `GET /request-supplies`                              |
| `portal-submit`                | 20/min IP + 10/min dept+IP                 | `POST /request-supplies`                             |
| `workspace-search`             | 60/min user/IP                             | `GET /api/search`                                    |
| `workspace-notifications`      | 90/min user/IP                             | Notification read/list APIs                          |
| `workspace-notifications-bulk` | 60/min user/IP                             | Mark-all-read API                                    |
| `campaign-claims`              | 60/min user/IP                             | Campaign claims modal API                            |
| `account-security`             | 5/min user+IP                              | Password change, Override PIN update, Audit prune    |
| `profile-update`               | 10/min user/IP                             | Profile update                                       |
| `pos-void`                     | 15/min user/IP                             | POS sale voiding (plus 5/10 Override PIN cooldown)   |
| `requisition-release`          | 20/min user/IP                             | Department requisition release                       |
| `heavy-export`                 | 15/min user/IP                             | CSV exports (reports, audit/activity logs, students) |
| `heavy-import`                 | 5/min user/IP                              | Student CSV import upload                            |
| `admin-backup-ops`             | 5/min user/IP                              | Backup create, upload, restore                       |

### HTTP & PHP Hardening

- **`SecurityHeaders` Middleware:** Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Strict-Transport-Security` (when HTTPS), and a strict `Content-Security-Policy` permitting only self, Cloudflare Turnstile (`https://challenges.cloudflare.com`), and configured Reverb WebSocket origins.
- **`docker/php/security.ini`:** `expose_php = Off`, `display_errors = Off`, `session.upload_progress.enabled = 0`, `fatal_error_backtraces = 0`, `max_input_nesting_level = 64`, `max_input_vars = 2000`, `post_max_size = 56M`, `upload_max_filesize = 52M`.
- **`docker/nginx/default.conf`:** `server_tokens off`, `fastcgi_hide_header X-Powered-By`, blocks hidden dotfiles, disables directory listing and PHP execution under `/storage/`, and enforces `immutable` 1-year browser caching on `/build/assets/`.

### File Storage Isolation & CSV Safety

- **Private Disk (`storage/app/private` via `local`):** Avatars (`avatars/`), requisition pickup signatures (`signatures/`), and student claim signatures (`signatures/`) are served exclusively through `PrivateMediaController` with auth, role/ownership validation, directory-traversal blocking, and binary magic-byte inspection (`PNG`, `JPEG`, `WEBP`).
- **CSV Injection Defense (`CsvSanitizer`):** Prefixes cells starting with `=`, `+`, `-`, `@`, `\t`, `\r`, `\n` (and whitespace/control-masked formula triggers) with `'`, while preserving plain negative numbers (`-5`, `-12.50`) and prepending UTF-8 BOM (`\xEF\xBB\xBF`).
- **Legal & RA 10173 Privacy Notice (`LegalConsentModal.jsx`):** Versioned consent modal (`v2.1`) documenting Terms & Conditions, Philippine Data Privacy Act of 2012 (RA 10173) Privacy Policy, and Essential Cookies Policy.

---

## 9. CSV Templates, Background Jobs & Scheduled Tasks

### Student Bulk CSV Import (`App\Jobs\ImportStudentsJob`)

- **Queue Timeout:** `300` seconds (processed asynchronously by `queue-worker`).
- **Downloadable Template (`GET /head/students/template`):**
    ```csv
    student_number,lrn,first_name,middle_name,last_name,suffix,grade_level,strand,section
    2026-0001,136472180001,Juan,Santos,Dela Cruz,Jr.,Grade 11,STEM,St. Matthew
    2026-0002,136472180002,Maria,,Reyes,,Grade 11,ABM,St. Luke
    ```
- **Required Header Columns:** `student_number`, `lrn`, `first_name`, `last_name`, `grade_level`, `strand`, `section` (`middle_name` and `suffix` are optional).
- **Duplicate & Error Handling:** Checks duplicates against existing active/trashed students in the target School Year and within the uploaded file. Skipped rows are written to a downloadable CSV-sanitized report (`storage/app/imports/reports/errors_*.csv`) and the Operations Head receives a live completion notification.

### Scheduled Artisan Commands (`routes/console.php`)

| Command Signature                                           | Schedule (`Asia/Manila`) | Purpose                                                                                                                            |
| ----------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `stocksync:purge-recycle-bin`                               | Daily (`00:00`)          | Permanently purges soft-deleted records older than `recycle_bin_retention_days` (default 30 days) across all 8 Recycle Bin models. |
| `stocksync:auto-backup --keep=7`                            | Daily at `02:00`         | Generates a SHA-256 verified MariaDB `.sql` dump (`stocksync_auto_*.sql`) and prunes older auto-backups beyond `--keep`.           |
| `stocksync:prune-notifications --days=90 --unread-days=180` | Weekly (Sun `03:00`)     | Deletes read notifications older than 90 days and unread notifications older than 180 days in chunks.                              |

---

## 10. Environment Configuration & Docker Infrastructure

### Container Topology

| Service        | Dev (`docker-compose.yml`)       | Prod (`docker-compose.prod.yml`)                       | Details                                                                                  |
| -------------- | -------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `app`          | `stocksync_app`                  | `stocksync_app_prod`                                   | PHP 8.5.12 FPM + OPcache (`128M`, JIT `64M`)                                             |
| `nginx`        | `stocksync_nginx` (`:8000`)      | `stocksync_nginx_prod` (`127.0.0.1:8000`, `:ro`)       | Nginx Alpine, gzip, `client_max_body_size 55M`                                           |
| `mariadb`      | `stocksync_mariadb` (`:3307`)    | `stocksync_mariadb_prod` (internal network only)       | MariaDB 11 + InnoDB healthcheck                                                          |
| `queue-worker` | `stocksync_queue`                | `stocksync_queue_prod` (`www-data`)                    | `queue:work --sleep=3 --tries=3 --timeout=90` (`--max-jobs=500 --max-time=3600` in prod) |
| `reverb`       | `stocksync_reverb` (`:8080`)     | `stocksync_reverb_prod` (`127.0.0.1:8080`, `www-data`) | `reverb:start --host=0.0.0.0 --port=8080`                                                |
| `scheduler`    | `stocksync_scheduler`            | `stocksync_scheduler_prod` (`www-data`)                | `schedule:work`                                                                          |
| `frontend`     | `stocksync_frontend` (`:5173`)   | _Not used_                                             | Node 24 Vite HMR dev server                                                              |
| `phpmyadmin`   | `stocksync_phpmyadmin` (`:8081`) | _Not used_                                             | Local DB management UI                                                                   |

> Production containers enforce `security_opt: [no-new-privileges:true]`, `PHP_OPCACHE_VALIDATE_TIMESTAMPS=0`, and non-root `www-data:www-data` execution for background workers.

### Key Environment Variables

| Category        | Variables                                                                                                                                                                                                                                                      | Notes                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **App & Proxy** | `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `APP_TIMEZONE=Asia/Manila`, `TRUSTED_PROXIES`, `APP_HTTP_PORT`, `PHP_OPCACHE_VALIDATE_TIMESTAMPS`                                                                                                    | Set `APP_DEBUG=false` and `TRUSTED_PROXIES` behind host Nginx/Cloudflare.              |
| **Database**    | `DB_CONNECTION=mariadb`, `DB_HOST=mariadb`, `DB_PORT=3306`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`                                                                                                                                    | Mandatory in `docker-compose.prod.yml`.                                                |
| **Drivers**     | `SESSION_DRIVER=database`, `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, `BROADCAST_CONNECTION=reverb`                                                                                                                                                  | Database-backed; no Redis required.                                                    |
| **Resend Mail** | `MAIL_MAILER=smtp`, `MAIL_SCHEME=smtps`, `MAIL_HOST=smtp.resend.com`, `MAIL_PORT=465`, `MAIL_USERNAME=resend`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`                                                                                                            | Sends custom branded verification & password reset emails (`resources/views/emails/`). |
| **Turnstile**   | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`                                                                                                                                                                                                                   | Enforced on login & Department Portal when configured.                                 |
| **Reverb**      | `REVERB_APP_ID`, `REVERB_APP_KEY`, `REVERB_APP_SECRET`, `REVERB_HOST`, `REVERB_PORT`, `REVERB_SCHEME`, `REVERB_ALLOWED_ORIGINS`, `REVERB_APP_RATE_LIMITING_ENABLED`, `REVERB_INTERNAL_HOST=reverb`, `REVERB_INTERNAL_PORT=8080`, `REVERB_INTERNAL_SCHEME=http` | Set `VITE_REVERB_*` matching public WSS host/port **before** running `npm run build`.  |
| **Prod Seed**   | `PROD_ADMIN_NAME`, `PROD_ADMIN_EMAIL`, `PROD_ADMIN_PASSWORD` (≥12 chars), `PROD_SCHOOL_NAME`                                                                                                                                                                   | Used once by `ProductionSeeder`; delete `PROD_ADMIN_PASSWORD` immediately afterward.   |

---

## 11. Deployment, Upgrade SOP & Troubleshooting

### Production Release / Update SOP

```bash
# 1. Create a pre-release verified database backup
docker compose -f docker-compose.prod.yml exec app php artisan stocksync:auto-backup

# 2. (Recommended) Toggle Maintenance Mode ON in /admin/dashboard

# 3. Pull latest main branch
git pull origin main

# 4. Rebuild production frontend assets & update PHP autoloader
npm ci && npm run build
docker compose -f docker-compose.prod.yml exec app composer install --no-dev --optimize-autoloader

# 5. Apply migrations & refresh Laravel caches
docker compose -f docker-compose.prod.yml exec app php artisan migrate --force
docker compose -f docker-compose.prod.yml exec app php artisan optimize:clear
docker compose -f docker-compose.prod.yml exec app php artisan optimize

# 6. Restart PHP-FPM, Queue Worker, Reverb & Scheduler to pick up new code
docker compose -f docker-compose.prod.yml exec app php artisan queue:restart
docker compose -f docker-compose.prod.yml restart app queue-worker reverb scheduler

# 7. Toggle Maintenance Mode OFF in /admin/dashboard and verify /up
```

### Host Reverse Proxy & Disaster Recovery

- Use `docker/nginx/host-reverse-proxy.conf.example` on the host Nginx server to terminate TLS (`443`), proxy standard HTTP traffic to `127.0.0.1:8000`, and proxy `/app` and `/apps` WebSocket upgrades to `127.0.0.1:8080`.
- Replicate `storage/app/backups/` and `storage/app/audit-archives/` to off-server storage (e.g., S3, Backblaze B2, or Google Drive via `rclone`) on a daily cron schedule.

### Troubleshooting Guide

| Symptom                                                  | Root Cause & Resolution                                                                                                                                                                      |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **WebSockets fail to connect in production**             | Verify host Nginx proxies `~ ^/apps?` to `127.0.0.1:8080` with `Upgrade` headers, `REVERB_ALLOWED_ORIGINS` matches your domain, and `npm run build` was run _after_ setting `VITE_REVERB_*`. |
| **Permission denied on `storage/` or `bootstrap/cache`** | Align ownership with container `www-data` (UID 33): `sudo chown -R 33:33 storage bootstrap/cache && sudo chmod -R 775 storage bootstrap/cache`.                                              |
| **Old JS/CSS or HMR errors when testing build**          | Remove `public/hot` before loading production builds (`rm -f public/hot`), or restart dev Vite (`docker compose restart frontend`).                                                          |
| **Queued Student CSV Import stuck in pending**           | Ensure `queue-worker` is running (`docker compose ps`) and check `/admin/dashboard` Failed Jobs card or `storage/logs/`.                                                                     |
| **Department Portal says PIN Locked**                    | Operations Head can immediately reset lockouts via `/head/departments` → **Unlock PIN** or **Rotate PIN**.                                                                                   |

---

## 12. Automated Test Suite & Git Workflow

### PHPUnit Suite (102 Automated Tests across 24 Files)

Tests execute against an isolated in-memory SQLite database (`phpunit.xml`) with Turnstile disabled and mail/cache/session arrays mocked:

| Test Suite (`tests/Feature/StockSync/`)  | Tests | Focus Area                                                                                               |
| ---------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------- |
| `RbacAndSecurityTest.php`                | 9     | Security headers, cross-role isolation, Staff Permission Matrix, maintenance bypass, Admin policy bounds |
| `AuthFlowTest.php`                       | 8     | Login, logout, password reset, tokenized email verification, inactive account blocking                   |
| `AdminOperationsHardeningTest.php`       | 7     | System health utilities, failed jobs, audit archive/prune, settings & School Year rules                  |
| `ErrorHandlingSecurityTest.php`          | 7     | Sanitized 403/404/419/429/500/503 Inertia & JSON responses, error reference IDs                          |
| `AdminHardeningTest.php`                 | 6     | Core accounts lifecycle, SQL backup/upload validation, Recycle Bin restore/purge, inspection             |
| `NotificationCenterTest.php`             | 6     | Notification persistence, read/unread toggles, role/permission scoping, deep links                       |
| `SecurityHardeningTest.php`              | 6     | CSP/HSTS, Turnstile, PIN lockouts, session revocation, password confirmation guards                      |
| `RateLimitingHardeningTest.php`          | 5     | 17 isolated rate buckets, cross-IP email throttles, Head Override PIN dual cooldown                      |
| `ScalabilityHardeningTest.php`           | 5     | Composite indexes, `PerPage` bounds, notification pruning, query limits                                  |
| `CsvSanitizationHardeningTest.php`       | 4     | Formula injection neutralization (`=`, `+`, `-`, `@`, whitespace-masked) + negative number preservation  |
| `GlobalSearchTest.php`                   | 4     | Role- and permission-scoped workspace search                                                             |
| `HeadHardeningTest.php`                  | 4     | Staff lifecycle + Reverb logout, inventory filtering, POS oversight, sanitized report exports            |
| `StaffHardeningTest.php`                 | 4     | POS shift/void guards, stock-in, requisitions, free-supply lookup boundaries                             |
| `ValidationSyncHardeningTest.php`        | 4     | Backend FormRequest constraints synced with frontend inputs                                              |
| `AccountAndPermissionsHardeningTest.php` | 3     | Profile updates, password changes, staff permission sync & revocation                                    |
| `HeadDistributionHardeningTest.php`      | 3     | Department PIN rotation/unlock, campaign schedule dates, student masterlist & CSV import                 |
| `ReportsAndAnalyticsTest.php`            | 3     | Executive dashboard analytics, CSV report streaming, public landing/portal                               |
| `StaffOperationsHardeningTest.php`       | 3     | Walk-in requisition encoding, verified releases, shift/receipt log filters                               |
| `AuditLogsCoverageTest.php`              | 2     | End-to-end audit logging across auth, POS, inventory, requisitions, and scheduled commands               |
| `AuditLogsIsolationAndEdgeCaseTest.php`  | 2     | Head vs. Admin audit log visibility isolation                                                            |
| `FileStorageSecurityTest.php`            | 2     | Private media auth/ownership checks, magic-byte validation, path-traversal blocking                      |
| `InventoryAndPosTest.php`                | 2     | Negative-stock ledger guard, POS checkout, Override PIN void, shift remittance                           |
| `RequisitionAndFreeSuppliesTest.php`     | 2     | Department requisition PIN lifecycle, partial-to-full free kit release & Double-Claim Lock               |
| `tests/Unit/ExampleTest.php`             | 1     | Base unit test sanity check                                                                              |

### Quality Assurance Commands

```bash
docker compose exec app ./vendor/bin/pint --test
docker compose exec app php artisan test
npx prettier --check "resources/js/**/*.{js,jsx}"
npm run build
```

### Standard Git Branching Workflow

- **`main`:** Production-ready releases (`v1.0.0-blade`, `v2.0.0`, `v2.2+`).
- **`v2-dev`:** Integration branch for feature, fix, and documentation merges.
- **Topic Branches:** `feat/*`, `fix/*`, `docs/*` branched from `v2-dev`, merged back via `--no-ff`, then promoted to `main`.
