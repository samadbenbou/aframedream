# A-FRAME DREAM — Website, CRM, CMS & ERP

Premium multilingual platform for **A-FRAME DREAM** (Gueliz, Marrakech): architecture, wooden construction and
outdoor living, with a dedicated investment landing page for the A-frame nature-tourism project between
**Marrakech and Essaouira along the RN8**.

| | |
|---|---|
| Public website | FR · AR (RTL) · EN · ES — scroll-driven 3D A-frame construction hero, services, projects, investment page with official tourism data, blog, contact / quote / meeting forms, investment-guide download, live chat |
| Admin (`/admin`) | CRM (leads, clients, client projects), ERP (quotations, invoices, payments, A4 PDFs), CMS (pages, services, projects, blog, FAQ, gallery, collections, media), investment guides & statistics, live chat inbox, settings, users — light/dark mode, 4 languages |
| Stack | Laravel 12 · PHP 8.3 · MySQL 8 · Sanctum · Reverb · mPDF — React 19 · TypeScript · Vite · Tailwind v4 · TanStack Query · React Hook Form + Zod · Framer Motion · GSAP ScrollTrigger · Three.js / React Three Fiber |

```
backend/    Laravel API, auth, CMS, CRM, ERP, PDFs, chat, SEO server        → backend/README.md
frontend/   React SPA: public site (src/site) + dashboard (src/admin)
deploy/     nginx, supervisor, cron, deploy.sh
docs/       API.md (contract) · ARCHITECTURE.md · BRAND.md · DEPLOYMENT.md
```

## Local development

Requirements: PHP 8.3 (ext: mbstring, intl, gd, pdo_mysql, zip), Composer 2, MySQL 8, Node 20+.

```bash
# 1. Backend
cd backend
cp .env.example .env            # set APP_ENV=local, APP_DEBUG=true, APP_URL=http://localhost:8000,
                                # FRONTEND_URL=http://localhost:5173, DB_*, ADMIN_EMAIL / ADMIN_PASSWORD,
                                # SANCTUM_STATEFUL_DOMAINS=localhost:5173, REVERB_* (any random strings locally)
composer install
php artisan key:generate
php artisan migrate --seed      # settings, 4-language content, first admin
php artisan guides:generate     # investment-guide PDFs (fr, ar, en, es) from CMS content
php artisan storage:link
php artisan serve               # http://localhost:8000
php artisan reverb:start        # WebSockets on :8080 (live chat, notifications) — separate terminal

# 2. Frontend
cd ../frontend
cp .env.example .env            # VITE_REVERB_* must match the backend REVERB_* values
npm install
npm run dev                     # http://localhost:5173 (proxies /api, /sanctum, /broadcasting to :8000)
```

* Website: `http://localhost:5173/fr` (or `/ar`, `/en`, `/es`) — `/investment` redirects to the visitor's language
* Dashboard: `http://localhost:5173/admin` — sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`

## Tests & builds

```bash
cd backend && php artisan test   # 89 feature/unit tests (MySQL database from phpunit.xml: aframedream_test)
cd frontend && npm run build     # TypeScript check + production build
```
CI runs both on every push (`.github/workflows/ci.yml`).

## Roles

| Role | Access |
|---|---|
| admin | everything, including users |
| manager | everything except users |
| sales | CRM, quotations, invoices (read), live chat, guides |
| accountant | CRM (read), quotations, invoices & payments |
| editor | website content, media, investment guides |

Defined in `backend/config/permissions.php`.

## Owner actions before launch

1. **Official logo** — add the SVG masters (docs/BRAND.md). The current symbol is a provisional placeholder.
2. **Madani Arabic** — add the licensed font files (web: `.woff2`, PDFs: `.ttf`).
3. **Photography** — upload approved photos/renders in Admin → Media library (no stock images are used).
4. **Legal identifiers** — ICE, RC, IF, Patente, CNSS, bank / RIB in Admin → Settings (printed on quotations and invoices).
5. **Privacy policy** — have the seeded draft reviewed (Law 09-08 / CNDP) and update the policy version.
6. **Social links** — YouTube and Facebook URLs in Admin → Settings once the pages exist.
7. **SMTP** — configure `MAIL_*` so lead notifications, guide links and documents are e-mailed.
8. **Tourism figures** — reviewed against official releases each year in Admin → Collections → Market indicators.

See `docs/DEPLOYMENT.md` for the production setup.
