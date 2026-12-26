# StockSync v2.2 — School Supplies Inventory, POS & Distribution System

**StockSync** is a full-stack, UUID-backed inventory, Point of Sale (POS), department requisition, and student free-supplies distribution platform built for schools.

## Tech Stack

- **Backend:** Laravel 12, PHP 8.5.12 (OPcache + JIT), MariaDB 11
- **Frontend:** Inertia.js + React 19, Tailwind CSS v4, Vite 7, Chart.js, Lucide Icons, Sileo Toasts
- **Realtime:** Laravel Reverb (WebSockets) + Laravel Echo
- **Security:** Argon2id hashing, Role-Based Access Control (Admin / Head / Staff + Staff Permission Matrix), Cloudflare Turnstile, CSP & HSTS headers, multi-bucket rate limiting, SHA-256 verified SQL backups & audit archives
- **Mail:** Resend SMTP (custom branded verification & password reset emails)
- **Containerization:** Docker & Docker Compose (`docker-compose.yml` for local dev/demo, `docker-compose.prod.yml` for production)

## Local Development & Client Demo Setup

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec app composer install
docker compose exec app php artisan key:generate
docker compose exec app php artisan migrate --seed
docker compose exec app php artisan storage:link
```

- App: `http://localhost:8000`
- Vite HMR: `http://localhost:5173`
- phpMyAdmin: `http://localhost:8081`

## Production Deployment (VPS / Server)

> Do **not** run `DatabaseSeeder` in production. Use `ProductionSeeder` with `PROD_ADMIN_*` values in `.env`, then remove `PROD_ADMIN_PASSWORD` from `.env` after seeding.

1. **Configure `.env`**
   ```bash
   cp .env.production.example .env
   ```
   Fill in `APP_URL`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `MAIL_PASSWORD` (Resend), `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`, `REVERB_APP_KEY` / `REVERB_APP_SECRET`, and `PROD_ADMIN_*` **before** building frontend assets (`VITE_REVERB_*` values are compiled into the Vite bundle).

2. **Ensure Writable Storage & Build Frontend**
   ```bash
   mkdir -p storage/framework/{sessions,views,cache/data} storage/logs storage/app/{backups,private,public,audit-archives,imports} bootstrap/cache
   sudo chown -R 33:33 storage bootstrap/cache
   sudo chmod -R 775 storage bootstrap/cache

   npm ci && npm run build
   ```

3. **Start Hardened Production Stack**
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   docker compose -f docker-compose.prod.yml exec app composer install --no-dev --optimize-autoloader
   docker compose -f docker-compose.prod.yml exec app php artisan key:generate --force
   docker compose -f docker-compose.prod.yml exec app php artisan migrate --force
   docker compose -f docker-compose.prod.yml exec app php artisan db:seed --class=ProductionSeeder --force
   docker compose -f docker-compose.prod.yml exec app php artisan storage:link
   docker compose -f docker-compose.prod.yml exec app php artisan optimize
   ```

4. **Host Reverse Proxy & TLS**
   - Use `docker/nginx/host-reverse-proxy.conf.example` on the host Nginx server to terminate HTTPS (port 443), proxy HTTP to `127.0.0.1:8000`, and proxy `/app` & `/apps` WebSockets to `127.0.0.1:8080`.
   - Sync `storage/app/backups/` to off-server storage (e.g., S3 / Backblaze / Google Drive via `rclone` cron) for disaster recovery.

## Quality Checks

```bash
docker compose exec app ./vendor/bin/pint --test
docker compose exec app php artisan test
npm run build
```
