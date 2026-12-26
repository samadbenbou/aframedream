# Deployment

Target: one Ubuntu 24.04 server (or VPS) serving everything from a single origin (`https://aframedream.ma`).

```
nginx ─┬─ /assets, /brand, /fonts …  → frontend/dist (static, long cache)
       ├─ /app (WebSocket)           → Laravel Reverb :8080
       └─ everything else            → PHP-FPM → Laravel (backend/public)
                                         ├─ /api/v1/*        REST API
                                         ├─ /sanctum, /broadcasting
                                         ├─ /sitemap.xml, /robots.txt
                                         └─ /{any}           SPA index.html + localized SEO tags
MySQL 8 · queue worker (supervisor) · Reverb (supervisor) · scheduler (cron)
```

## Quickest way: containers

The `Dockerfile` holds the whole site (pages, API, `/admin`, queue worker, scheduler). On every start it migrates the
database; on the first start it also creates the starter content and the administrator. Live chat uses polling, since
Reverb is not started. Keep two things: the MySQL database and the volume at `/app/backend/storage/app` (uploads, PDFs
and, when `APP_KEY` is not set, the encryption key). Run a single copy of the web container.

**On a server (VPS) with Docker**, 4 GB of memory recommended because the image is built there. Point the domain to it first.

```bash
git clone https://github.com/samadbenbou/aframedream && cd aframedream
cat > .env <<EOF
DOMAIN=aframedream.ma
DB_PASSWORD=$(openssl rand -hex 24)
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<at least 10 characters>
EOF
docker compose up -d --build      # HTTPS certificates are automatic
```
Update: `git pull && docker compose up -d --build`.

**On Railway**: new project from this repository, add a MySQL database, add a volume at `/app/backend/storage/app`,
generate a domain, and set `DB_URL=${{MySQL.MYSQL_URL}}`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Each merge to `main` is deployed.

E-mail: set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` and `MAIL_FROM_ADDRESS`. Back up the database and the volume.
The rest of this page is the installation without containers.

## Vercel, with a free database

`vercel.json` declares two services in one project: the built pages (`frontend/`) and the API in a container
(`backend/Dockerfile.vercel`, `backend/docker/vercel/`). Until a database is connected, the public pages show their
built-in content (`frontend/public/content`, written by `php artisan content:snapshot`) and nobody can sign in to `/admin`.

1. Vercel, project **Settings → Build and Deployment → Root Directory**: empty (the top of the repository). While it is
   `frontend`, only `frontend/vercel.json` applies and the site has no API.
2. Create a TiDB Cloud Starter cluster (MySQL-compatible) and connect it to the
   project with its Vercel integration, framework "General". It adds `TIDB_HOST`, `TIDB_PORT`, `TIDB_USER`, `TIDB_PASSWORD`, `TIDB_DATABASE`.
3. **Settings → Environment Variables**, Production: `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the first administrator, and
   `APP_URL` once the site has its own domain. Optional: `MAIL_*`, `LEADS_NOTIFY_EMAILS`, `APP_KEY`. With a Gmail account: `MAIL_HOST=smtp.gmail.com`, `MAIL_PORT=587`, the address as `MAIL_USERNAME` and `MAIL_FROM_ADDRESS`, an app password as `MAIL_PASSWORD`. Until `MAIL_HOST` is set, no guide e-mail is sent and the form does not announce one.
4. Redeploy. The first request creates the tables, the starter content and the administrator (about a minute; other visitors see the built-in content meanwhile).

Checking the installation: open `/api/v1/site` on the site.

| Answer | Meaning |
|---|---|
| Vercel's "The page could not be found" | The API is not deployed: the Root Directory is still `frontend`, or the project was not redeployed |
| `{"error":"no database"}` | The API runs, but the `TIDB_*` variables are missing (this is normal on previews) |
| `The site is being prepared` for more than two minutes | The database refuses the setup: the reason is in the project's runtime logs |
| Contact details and settings in JSON | Everything runs |

The functions must run next to the database, because each page needs several queries: `regions` in `vercel.json` is
`hnd1` (Tokyo), where the current cluster is. Change it when the database moves (`fra1` for Frankfurt).

How it differs from a server:
- Uploaded files are stored in the database. Vercel refuses requests over 4.5 MB: large photos are resized in the browser, videos must be linked.
- Published changes appear on the website after about 10 seconds, on the second page load (the CDN refreshes in the background).
- E-mails are sent during the request, live chat uses polling, and a daily cron calls `/api/v1/daily-tasks`.
- `APP_KEY` follows from the database password unless it is set: changing that password signs everyone out.
- Preview deployments never use the live database.
- Changing `ADMIN_PASSWORD` later has no effect; use "Forgot password" or Profile.

## 1. Server packages

```bash
sudo apt install nginx mysql-server php8.3-fpm php8.3-{mysql,mbstring,xml,intl,gd,zip,curl,bcmath} unzip supervisor
```
Install Composer 2 and Node.js 20+.

## 2. Database

```sql
CREATE DATABASE aframedream CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'aframedream'@'localhost' IDENTIFIED BY '<strong password>';
GRANT ALL ON aframedream.* TO 'aframedream'@'localhost';
```

## 3. Application

```bash
git clone https://github.com/samadbenbou/aframedream /var/www/aframedream
cd /var/www/aframedream/backend
cp .env.example .env          # then edit: APP_URL, DB_*, MAIL_*, REVERB_*, SANCTUM_STATEFUL_DOMAINS, ADMIN_*
composer install --no-dev --optimize-autoloader
php artisan key:generate
php artisan reverb:install    # or set REVERB_APP_ID / KEY / SECRET yourself (random strings)
php artisan migrate --seed    # settings, 4-language content, the owner's visuals (media library) + first admin (ADMIN_EMAIL / ADMIN_PASSWORD)
php artisan guides:generate --if-missing   # builds the investment-guide PDFs (fr, ar, en, es) from CMS content
php artisan storage:link
cd ../frontend && npm ci && npm run build
```
`frontend/.env` (build time): `VITE_REVERB_APP_KEY`, `VITE_REVERB_HOST=aframedream.ma`, `VITE_REVERB_PORT=443`,
`VITE_REVERB_SCHEME=https` (the API also publishes these values at runtime).

Permissions: `chown -R www-data:www-data backend/storage backend/bootstrap/cache`.

PHP upload limits (`/etc/php/8.3/fpm/conf.d/99-aframedream.ini`) — media uploads accept videos up to 100 MB:
```ini
upload_max_filesize = 105M
post_max_size = 110M
memory_limit = 512M
```

## 4. Web server & processes

* nginx site: `deploy/nginx.conf` (TLS with certbot: `sudo certbot --nginx -d aframedream.ma -d www.aframedream.ma`)
* supervisor: `deploy/supervisor.conf` (queue worker + Reverb)
* cron: `deploy/crontab.txt` (Laravel scheduler)

## 5. Updates

`./deploy/deploy.sh` — pulls, installs, migrates, caches, builds the frontend and restarts workers.

## 6. Production checklist

- [ ] `APP_ENV=production`, `APP_DEBUG=false`, HTTPS only, `SESSION_SECURE_COOKIE=true`
- [ ] SMTP credentials set (`MAIL_*`) and a test e-mail received; SPF/DKIM for aframedream.ma
- [ ] `LEADS_NOTIFY_EMAILS` set
- [ ] Madani Arabic font files installed; optional logo SVG masters (docs/BRAND.md)
- [ ] Contact details, company figures and booking link confirmed (README → Owner actions)
- [ ] Company legal identifiers (ICE, RC, IF, Patente, CNSS, bank/RIB) filled in Admin → Settings — they print on quotations and invoices
- [ ] Privacy policy reviewed by a legal advisor (Moroccan Law 09-08 / CNDP declaration) and `privacy.version` updated
- [ ] Investment guide PDFs reviewed (or replaced with designed versions) in Admin → Investment guides
- [ ] Tourism figures checked against the latest official releases in Admin → Content → Collections
- [ ] YouTube and Facebook URLs added in Admin → Settings when the pages exist
- [ ] Database backups (e.g. daily `mysqldump` + off-site copy of `backend/storage/app`)
