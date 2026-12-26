<div align="center">

# StockSync v2.2

### School Supplies Inventory, Point of Sale (POS), Department Requisition & Free Student Supplies Distribution System

![PHP](https://img.shields.io/badge/PHP-8.5.12-777BB4?style=for-the-badge&logo=php&logoColor=white)
![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Inertia.js](https://img.shields.io/badge/Inertia.js-3-9553E9?style=for-the-badge&logo=inertia&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-11-003545?style=for-the-badge&logo=mariadb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-15803D?style=for-the-badge)

</div>

---

## Overview

**StockSync** is a full-stack, **UUID-backed** school supplies operations platform built to unify **Master Inventory Management**, **Point of Sale (POS)**, **PIN-Protected Department Requisitions**, and **Free Student Supply Kit Distribution** in one secure, real-time web application.

Built with **Laravel 12**, **Inertia.js + React 19**, **MariaDB 11**, and **Laravel Reverb WebSockets**, StockSync enforces strict separation of duties across **System Administrators**, **Operations Heads**, and **Counter Staff** (governed by a dynamic 5-module permission matrix), while providing a frictionless public portal for school departments—complete with bilingual **English / Filipino** support, **Light / Dark themes**, printable **Code128B barcodes**, **CSV & Print-to-PDF reports**, and **SHA-256 verified backups**.

---

## Table of Contents

- [Core Highlights](#core-highlights)
- [Roles & Dynamic Staff Permission Matrix](#roles--dynamic-staff-permission-matrix)
- [System Modules & Features](#system-modules--features)
- [Tech Stack & Architecture](#tech-stack--architecture)
- [Security & Compliance](#security--compliance)
- [Local Development & Demo Setup](#local-development--demo-setup)
- [Production Deployment (VPS / Server)](#production-deployment-vps--server)
- [Scheduled Automation](#scheduled-automation)
- [Project Structure](#project-structure)
- [Testing & Quality Checks](#testing--quality-checks)
- [License](#license)

---

## Core Highlights

- **Strict UUID Architecture:** All domain tables use UUID primary and foreign keys to prevent sequential ID enumeration.
- **Concurrency-Safe Stock Ledger:** Every stock-in, POS sale, void return, department release, student kit claim, and adjustment runs inside pessimistic-locked database transactions (`lockForUpdate()`) with `Balance Before → Balance After` tracking and negative-stock prevention.
- **Real-Time Operations (Laravel Reverb):** Live private WebSocket alerts for low stock, void requests, shift closures, requisition submissions, department PIN lockouts, permission changes, maintenance mode broadcasts, and instant remote session revocation.
- **Bilingual & Theme-Ready UI:** Instant **English (`EN`) / Filipino (`FIL`)** switcher, persistent **Light / Dark Mode**, collapsible sidebar, role-scoped **Global Quick Search**, persistent **Notification Center**, and built-in **Help Center**.
- **Production-Hardened Out of the Box:** Argon2id password hashing, Cloudflare Turnstile, CSP & HSTS headers, 17 isolated rate-limiter buckets, private authenticated media streaming (avatars & digital signatures), CSV formula-injection neutralization, and SHA-256 verified SQL backups & audit archives.

---

## Roles & Dynamic Staff Permission Matrix

StockSync enforces strict role isolation via middleware (`role:admin`, `role:head`, `role:staff`) and authorization policies:

| Role                          | Access Scope        | Key Responsibilities                                                                                                                                                                                                                                                                                                              |
| ----------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **System Admin** (`admin`)    | `/admin/*`          | Technical maintenance, system health, Maintenance Mode, Core Accounts (Admin/Head), branding & security settings, School Year rollover, immutable audit logs & archives, SHA-256 DB backups/restores, Central Recycle Bin, and read-only support inspection.                                                                      |
| **Operations Head** (`head`)  | `/head/*`           | Master inventory (categories, suppliers, products, barcodes), stock ledger & adjustment approvals, POS shift verification & Override PIN, department management & PIN rotation, requisition reviews, student masterlist & CSV imports, free supply campaigns, staff management, operational activity logs, and executive reports. |
| **Counter Staff** (`staff`)   | `/staff/*`          | Frontline counter operations strictly controlled by the Head's **Staff Permission Matrix**, plus personal dashboard, shift/receipt logs, and Quick Guide.                                                                                                                                                                         |
| **Department Representative** | `/request-supplies` | Public PIN-protected portal (no account required) to browse office supplies, submit department requisitions, and track request status by reference number.                                                                                                                                                                        |

### Granular Staff Module Permissions

The Operations Head can toggle these 5 permissions per staff member in real time:

| Permission Flag                 | Controlled Workspace Capability                                                                           |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `can_access_pos`                | Open/close POS shifts, scan barcodes/SKUs, process checkouts, print receipts, and submit/override voids.  |
| `can_stock_in`                  | Receive supplier deliveries with unit cost tracking and submit stock damage/variance adjustment requests. |
| `can_encode_dept_requisitions`  | Encode walk-in department supply requests for Operations Head review.                                     |
| `can_release_dept_requisitions` | Release approved department requisitions verified via 6-digit Dept PIN or Digital Signature Pad.          |
| `can_release_free_supplies`     | Search active students (Student No., LRN, or Name) and release partial or full free supply kits.          |

---

## System Modules & Features

### Public & Department Portal

- **Branded Landing Page (`/`):** Displays dynamic school branding, contacts, social links, operational overview, FAQ, and RA 10173 legal notices (Terms, Privacy, Essential Cookies).
- **PIN-Protected Department Portal (`/request-supplies`):** Rotating 6-digit Department Access PIN with automatic expiry, failed-attempt lockout, Cloudflare Turnstile verification, and live reference number status tracking.

### System Admin Command Center (`/admin/*`)

- **System Health & Maintenance:** Live MariaDB, disk, session, queue, and daily/single log monitoring; Maintenance Mode toggle (Admin bypass + live broadcast); cache/log clearing; non-admin session revocation; and Failed Jobs retry/flush manager.
- **Core Account Governance:** Create, update, deactivate, reset passwords for, and archive System Admin and Operations Head accounts.
- **Settings & School Year Rollover:** Manage school logo, receipt headers/footers, contact/social info, Department PIN security policies, Recycle Bin retention period, and active/archived School Years.
- **Audit Logs & Verified Archives:** Filterable immutable audit trail with CSV export and password-confirmed Archive & Prune (minimum 90-day retention, SHA-256 checksummed archives).
- **Database Backups & Restore:** Create, upload (`.sql` up to 50 MB with binary/magic-byte validation), verify SHA-256 integrity, download, and restore MariaDB backups.
- **Central Recycle Bin:** Single and bulk restore or permanent purge across 8 soft-deletable modules (`user`, `school_year`, `category`, `supplier`, `product`, `department`, `student`, `campaign`).
- **Read-Only Support Inspection:** Paginated cross-module viewer across Inventory, POS Sales, Requisitions, and Free Supply Campaigns.

### Operations Head Workspace (`/head/*`)

- **Executive Dashboard & Reports Center:** Live KPIs, Chart.js sales trends, and 5 reports (**POS Sales**, **Inventory Valuation**, **Stock Card Ledger**, **Department Requisitions**, **Free Student Supplies**) exportable as sanitized **CSV** or **Print / Save PDF** (A4 Landscape official letterhead).
- **Master Inventory & Barcode Printing:** Full CRUD for Categories, Suppliers, and Products (`school_supply_sale`, `office_supply`, `free_student_kit`) with bulk archiving and printable **Code128B** SVG barcode label sheets.
- **Stock Card Ledger & Adjustments:** Direct Stock-In receiving, full movement audit trail, and approval queue for `damaged`, `expired`, `missing`, and `audit_variance` adjustments.
- **POS Oversight:** Manage 6-digit Head Override PIN, review pending void requests, audit sales history, and verify closed shifts (expected vs. declared cash variance).
- **Departments & Requisitions:** Manage department monthly quotas, rotate/unlock Department PINs, and approve, partially approve, mark ready for pickup, or reject requisitions.
- **Student Masterlist & Free Supply Campaigns:** School-year scoped student records (with LRN, suffix, strand, grade level, section), asynchronous **queued CSV bulk import** with downloadable error reports, and targeted free-supply campaigns with live claim progress tracking.
- **Staff Management & Activity Logs:** Staff provisioning, dynamic permission toggles, account status/password controls, and role-isolated operational activity logs.

### Counter Staff Workspace (`/staff/*`)

- **POS Counter & Shift Control:** Open shift cash floats, instant barcode/SKU scanning, exact cash presets, printable receipts, Head Override PIN or request-based voids, pending-void closure guard, and shift remittance declaration.
- **Shift History & Receipt Reprints:** Filter past shifts and reprint completed or voided receipts.
- **Stock-In & Variance Reporting:** Log incoming deliveries and submit stock adjustment requests.
- **Department Requisition Releasing:** Encode walk-in requests, release approved items via Department PIN or Digital Signature Pad, and print **Issuance Slips**.
- **Free Student Supplies Releasing:** Partial-to-full kit distribution with digital signature capture, printable **Claim Slips**, campaign schedule notices, and permanent **Double-Claim Lock** once completed.

---

## Tech Stack & Architecture

| Layer                  | Technologies                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Backend**            | Laravel 12 (`^12.0`), PHP 8.5.12 FPM (OPcache 128 MB + JIT tracing), Laravel Sanctum (`^4.5`)                       |
| **Database**           | MariaDB 11 (29 tables, strict UUID keys, composite scalability indexes)                                             |
| **Frontend**           | Inertia.js (`^3.11`), React 19 (`^19.3`), Tailwind CSS v4 (`^4.3`), Vite 7 (`^7.0` with vendor chunk splitting)     |
| **UI & Visualization** | Chart.js (`^4.5`), Lucide React (`^1.94`), Sileo Toasts (`^0.1.6`), Custom Code128B SVG Barcodes                    |
| **Real-Time**          | Laravel Reverb (`^1.15`), Laravel Echo (`^2.6`), Pusher JS (`^8.6`)                                                 |
| **Mail & Bot Defense** | Resend SMTP (custom branded verification & password reset emails), Cloudflare Turnstile                             |
| **Containerization**   | Docker & Docker Compose (`docker-compose.yml` for dev/demo, `docker-compose.prod.yml` for production), Nginx Alpine |
| **Quality & Testing**  | PHPUnit 11 (`^11.5`), Laravel Pint (`^1.24`), Prettier (`^3.10`)                                                    |

---

## Security & Compliance

- **Credential & Session Protection:** Argon2id password hashing, tokenized + signed email verification links, database-backed sessions (`SESSION_ENCRYPT=true`, `HttpOnly`, `SameSite=Lax` in production), and sensitive input scrubbing (`password`, `override_pin`, `access_pin`, `pin`).
- **HTTP Hardening:** `SecurityHeaders` middleware enforces `Content-Security-Policy`, `Strict-Transport-Security` (HTTPS), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **Multi-Bucket Rate Limiting:** 17 isolated rate limiters across login, password reset, email verification, Department Portal tracking/submissions, global search, notifications, POS voids, requisition releases, heavy CSV exports/imports, and database backup/restore operations.
- **Private Media Isolation:** User avatars and recipient digital signatures are stored on the private `local` disk and streamed exclusively via `PrivateMediaController` with authentication, RBAC/ownership checks, path-traversal guards, and magic-byte MIME verification (`PNG`, `JPEG`, `WEBP`). Public `/storage` holds only non-sensitive school logos and product thumbnails, hardened in Nginx.
- **CSV Formula Injection Defense:** `CsvSanitizer` neutralizes leading spreadsheet formula payloads (`=`, `+`, `-`, `@`, control/whitespace-masked formulas) while preserving valid negative numbers and UTF-8 BOM encoding (`₱`, `Ñ/ñ`).
- **PHP & Container Hardening:** Disables `expose_php`, `display_errors`, `session.upload_progress.enabled`, and `fatal_error_backtraces`; production containers run with `no-new-privileges:true` and non-root `www-data` workers.

---

## Local Development & Demo Setup

### Prerequisites

- [Docker](https://www.docker.com/) & Docker Compose

### Quick Start

```bash
# 1. Clone the repository
git clone [https://github.com/phpMyYang/stocksync.git](https://github.com/phpMyYang/stocksync.git)
cd stocksync

# 2. Create local environment file
cp .env.example .env

# 3. Build and start all 8 development containers
docker compose up -d --build

# 4. Install dependencies, generate key, run migrations & demo seeders, and link storage
docker compose exec app composer install
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --seed
docker compose exec app php artisan storage:link
```

### Local Service Endpoints

| Service                         | Address                 |
| ------------------------------- | ----------------------- |
| **StockSync Web App**           | `http://localhost:8000` |
| **Vite Dev Server (HMR)**       | `http://localhost:5173` |
| **Laravel Reverb (WebSockets)** | `ws://localhost:8080`   |
| **phpMyAdmin**                  | `http://localhost:8081` |
| **MariaDB (Host Port)**         | `127.0.0.1:3307`        |

### Default Demo Accounts (`DatabaseSeeder`)

> **Local / Demo Only:** Never run `DatabaseSeeder` in production.

| Role                | Email                   | Password      | Additional Info                                      |
| ------------------- | ----------------------- | ------------- | ---------------------------------------------------- |
| **System Admin**    | `admin@stocksync.local` | `Admin@12345` | Full technical & governance access                   |
| **Operations Head** | `head@stocksync.local`  | `Head@12345`  | Default Override PIN: `123456`                       |
| **Counter Staff**   | `staff@stocksync.local` | `Staff@12345` | POS, Free Supplies & Dept Release enabled by default |

---

## Production Deployment (VPS / Server)

> **Important:** Use `ProductionSeeder` instead of `DatabaseSeeder`, then remove `PROD_ADMIN_PASSWORD` from `.env` immediately after the initial seed.

### 1. Configure `.env`

```bash
cp .env.production.example .env
```

Set all required production values **before** running `npm run build` (since `VITE_REVERB_*` values are compiled into the frontend bundle):

- `APP_URL`, `TRUSTED_PROXIES`
- `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`
- `MAIL_PASSWORD` & `MAIL_FROM_ADDRESS` (Resend verified domain)
- `TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY` (Cloudflare Turnstile)
- `REVERB_APP_KEY`, `REVERB_APP_SECRET`, `REVERB_HOST`, `REVERB_ALLOWED_ORIGINS`
- `PROD_ADMIN_NAME`, `PROD_ADMIN_EMAIL`, `PROD_ADMIN_PASSWORD` (min. 12 chars), `PROD_SCHOOL_NAME`

### 2. Prepare Storage Permissions & Build Frontend Assets

```bash
mkdir -p storage/framework/{sessions,views,cache/data} \
         storage/logs \
         storage/app/{backups,private,public,audit-archives,imports} \
         bootstrap/cache

sudo chown -R 33:33 storage bootstrap/cache
sudo chmod -R 775 storage bootstrap/cache

npm ci && npm run build
```

### 3. Launch Hardened Production Stack

```bash
docker compose -f docker-compose.prod.yml up -d --build
docker compose -f docker-compose.prod.yml exec app composer install --no-dev --optimize-autoloader
docker compose -f docker-compose.prod.yml exec app php artisan key:generate --force
docker compose -f docker-compose.prod.yml exec app php artisan migrate --force
docker compose -f docker-compose.prod.yml exec app php artisan db:seed --class=ProductionSeeder --force
docker compose -f docker-compose.prod.yml exec app php artisan storage:link
docker compose -f docker-compose.prod.yml exec app php artisan optimize
```

### 4. Host Nginx Reverse Proxy & Off-Server Backups

- Copy `docker/nginx/host-reverse-proxy.conf.example` to your host Nginx configuration to terminate HTTPS (`443`), proxy HTTP traffic to `127.0.0.1:8000`, and proxy `/app` & `/apps` WebSockets to `127.0.0.1:8080`.
- Sync `storage/app/backups/` and `storage/app/audit-archives/` off-server (e.g., S3, Backblaze B2, or Google Drive via `rclone`) for disaster recovery.

---

## Scheduled Automation

Managed automatically by the `scheduler` container (`Asia/Manila` timezone via `routes/console.php`):

| Artisan Command                                             | Schedule             | Purpose                                                                                       |
| ----------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------- |
| `stocksync:purge-recycle-bin`                               | Daily                | Permanently purges soft-deleted records past `recycle_bin_retention_days` (default: 30 days). |
| `stocksync:auto-backup --keep=7`                            | Daily at `02:00`     | Generates a SHA-256 verified MariaDB `.sql` snapshot and retains the latest 7 auto-backups.   |
| `stocksync:prune-notifications --days=90 --unread-days=180` | Weekly (Sun `03:00`) | Prunes aged read (>90d) and unread (>180d) notifications in chunks.                           |

---

## Project Structure

```text
stocksync/
├── app/
│   ├── Actions/           # Transactional domain actions (Inventory, POS, Requisition, FreeSupplies, Staff)
│   ├── Console/Commands/  # Scheduled commands (auto-backup, purge-recycle-bin, prune-notifications)
│   ├── Enums/             # Backed enums (UserRole, ProductType, StockMovementType, statuses)
│   ├── Events/            # Reverb broadcast events (HeadOperation, StaffNotification, ForceUserLogout, Maintenance)
│   ├── Http/
│   │   ├── Controllers/   # Role-isolated controllers (Admin/, Head/, Staff/, Public/, Auth/)
│   │   ├── Middleware/    # SecurityHeaders, CheckMaintenanceMode, RBAC & Permission Matrix guards
│   │   └── Requests/      # FormRequest validation classes
│   ├── Jobs/              # Background queued jobs (ImportStudentsJob)
│   ├── Models/            # Strict UUID Eloquent models (24 models)
│   ├── Policies/          # Authorization policies (UserPolicy)
│   ├── Services/          # Core business services (Ledger, Analytics, Exports, Backups, Archives, Search, Notifications)
│   └── Support/           # Helpers (CsvSanitizer, PhDate, PerPage, SqlLike)
├── database/
│   ├── migrations/        # UUID schema migrations & composite scalability indexes
│   └── seeders/           # DatabaseSeeder (dev/demo) & ProductionSeeder (prod bootstrap)
├── docker/
│   ├── nginx/             # Container Nginx config & Host HTTPS/WebSocket reverse proxy template
│   └── php/               # OPcache JIT & PHP security hardening configs
├── resources/
│   ├── css/               # Tailwind v4 theme, components & dark mode styles
│   ├── js/
│   │   ├── components/    # Modular React components (admin, analytics, free-supplies, inventory, pos, requisitions, ui, legal)
│   │   ├── contexts/      # PreferencesContext (EN/FIL locale & Light/Dark mode)
│   │   ├── hooks/         # Realtime Echo listeners, navigation loading, debounce, client pagination
│   │   ├── layouts/       # AppLayout & AuthLayout
│   │   ├── lib/locales/   # Bilingual EN/FIL translation dictionaries & Help Center docs
│   │   └── pages/         # Inertia pages (public/, auth/, admin/, head/, staff/, settings/, help-center/, notifications/)
│   └── views/             # Root Blade shell & branded verification/password-reset emails
├── routes/                # web.php, auth.php, channels.php, console.php
├── tests/Feature/StockSync/ # 23 automated feature & security hardening test suites
├── Dockerfile
├── docker-compose.yml
└── docker-compose.prod.yml
```

---

## Testing & Quality Checks

StockSync includes **102 automated PHPUnit tests** across **23 StockSync feature & security hardening suites** (covering RBAC, Auth, Inventory, POS, Requisitions, Free Supplies, Audit Logs, CSV Sanitization, File Storage Security, Rate Limiting, Error Handling, Notifications, Global Search, and Scalability) plus unit tests.

```bash
# Run full automated test suite
docker compose exec app php artisan test

# Run StockSync feature suites only
docker compose exec app php artisan test tests/Feature/StockSync

# Verify PHP code style (Laravel Pint)
docker compose exec app ./vendor/bin/pint --test

# Verify frontend formatting & production build
npx prettier --check "resources/js/**/*.{js,jsx}"
npm run build
```

---

## License

StockSync is open-sourced software licensed under the [MIT License](https://opensource.org/licenses/MIT).
