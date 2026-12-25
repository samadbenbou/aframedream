# A-FRAME DREAM — Website, CRM, CMS & ERP

Premium multilingual platform for **A-FRAME DREAM** (Gueliz, Marrakech): architecture, wooden construction and
outdoor living, with a dedicated investment landing page for the A-frame nature-tourism project between
**Marrakech and Essaouira along the RN8**.

| | |
|---|---|
| Public website | FR · AR (RTL) · EN · ES — scroll-driven 3D A-frame construction hero, services, projects, investment page with official tourism data, blog, contact / quote / meeting forms, investment-guide download, live chat |
| Admin (`/admin`) | calendar and tasks, appointments booked on the website, messages between staff, support tickets, CRM (leads, clients with QR code, PDF sheet and business card scan, client projects, referrals), ERP (quotations, invoices, payments, promo codes, A4 PDFs), purchasing (suppliers, supplier invoices, payments made), expenses and staff refunds, accounting with a CSV journal, team (staff records, photos, documents, leave, business cards with QR), contracts signed online, CMS (pages, services, projects, blog, FAQ, gallery, collections, media), investment guides & statistics, live chat inbox, settings, users, notifications on phones and computers, installable as an app, assistant by text and voice (Darija, French, Arabic, English, Spanish) — light/dark mode, 4 languages |
| Stack | Laravel 12 · PHP 8.3 · MySQL 8 · Sanctum · Reverb · mPDF — React 19 · TypeScript · Vite · Tailwind v4 · TanStack Query · React Hook Form + Zod · Framer Motion · GSAP ScrollTrigger · Three.js / React Three Fiber |

```
backend/    Laravel API, auth, CMS, CRM, ERP, PDFs, chat, SEO server        → backend/README.md
frontend/   React SPA: public site (src/site) + dashboard (src/admin)
workers/    assistant: Cloudflare Worker with the free AI models      → workers/assistant/README.md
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
php artisan content:snapshot    # after changing seeded content: refreshes the static copy shown when the API is down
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
cd backend && php artisan test   # 150 feature/unit tests (MySQL database from phpunit.xml: aframedream_test)
cd frontend && npm run build     # TypeScript check + production build
```
CI runs both on every push (`.github/workflows/ci.yml`).

## Roles

Everyone has the shared calendar and their own tasks; admin and manager also see and edit everyone's.
Everyone can write to colleagues, in conversations only their members can read. Admin, manager and sales answer support tickets. The `hr` role handles staff records, leave, documents and employment contracts.

| Role | Access |
|---|---|
| admin | everything, including users |
| manager | everything except users |
| sales | CRM, quotations, invoices (read), suppliers (read, without bank details), live chat, guides |
| marketing | website content, blog, media, leads and clients (read, export), live chat, guides |
| accountant | CRM (read), quotations, invoices & payments, suppliers & supplier invoices, expenses, accounting, team (read) |
| editor | website content, media, investment guides |

Defined in `backend/config/permissions.php`.

## Owner actions before launch

1. **Contact details** — the brief's details are used (contact@aframedream.ma, +212 604-537295, Gueliz). The reference
   site also shows +212 (0) 661-488052, Invest@aframedream.ma and an address on the N8 (Tafetacht, Kechoula 44102):
   confirm which are current in Admin → Settings → Contact.
2. **Company figures** — the reference site's figures (189K MAD invested, +4 investors, +2 years, +1 A-frame built) are
   seeded **inactive**. Check each against company records, then switch it on in Admin → Content → Collections.
3. **Booking link** — the reference site's Calendly page is linked next to the meeting forms; clear it in
   Settings → Contact if it is no longer used.
4. **Madani Arabic** — add the licensed font files (web: `.woff2`, PDFs: `.ttf`).
5. **Photography** — the seeded visuals are the reference site's concept renders (captioned as such). Confirm the
   rights to use them. Services are illustrated with free Unsplash photos (captioned as illustrations): replace them
   with photos of your own work in Admin → Content → Services when you have some.
6. **Logo masters (optional)** — the official logo is installed from the reference site's PNGs; SVG masters from the
   designer can replace them without code changes (docs/BRAND.md).
7. **Legal identifiers** — ICE, RC, IF, Patente, CNSS, bank / RIB in Admin → Settings (printed on quotations and invoices).
8. **Privacy policy** — have the seeded draft reviewed (Law 09-08 / CNDP) and update the policy version.
9. **Social links** — YouTube and Facebook URLs in Admin → Settings once the pages exist.
10. **SMTP** — configure `MAIL_*` so lead notifications, guide links and documents are e-mailed.
11. **Tourism figures** — reviewed against official releases each year in Admin → Collections → Market indicators.

See `docs/DEPLOYMENT.md` for the production setup.
