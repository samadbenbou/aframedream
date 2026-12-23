# Architecture

```
aframedream/
├── backend/            Laravel 12 (PHP 8.3) — REST API, auth, CMS, CRM, ERP, PDFs, live chat, SEO server
├── frontend/           React 19 + TypeScript + Vite + Tailwind v4 — public website and /admin dashboard (one SPA, two bundles)
├── deploy/             nginx, supervisor, cron, deploy script
├── docs/               API contract, brand notes, deployment, this file
└── .github/workflows/  CI (PHPUnit on MySQL 8 + frontend build)
```

## Backend (Laravel)

| Area | Main pieces |
|---|---|
| Content model | JSON translatable columns `{fr, ar, en, es}` via `App\Models\Concerns\HasTranslations`; per-language publishing with `published_locales`; localized slugs (`slug->fr`) |
| CMS | `services`, `projects` (portfolio), `blog_posts`, `blog_categories`, `faqs`, `gallery_items`, `page_sections` (ordered blocks per page), `collection_items` (editorial lists incl. tourism market data), `media`, `settings` |
| CRM | `leads` (+ `lead_activities` timeline), `clients`, `client_projects`; every public form creates a lead with source, language, consent timestamp and privacy-policy version |
| ERP | `quotations` / `invoices` with line items, server-side totals and VAT breakdown, gap-free yearly numbering (`document_sequences`, row lock), `payments` driving invoice status |
| Purchasing | `suppliers`, `supplier_invoices` (amounts HT + VAT, original file on the private disk, optional `client_project_id` for project costs), `supplier_payments` driving the status; `overdue` is derived from `due_date`, never stored |
| Team | `team_members`: staff records, most without a login; optional unique `user_id` links a dashboard account; `client_project_team_member` assigns people to projects |
| Documents | mPDF A4 templates (FR/EN/ES LTR, AR RTL with Arabic shaping) + print-ready HTML; investment-guide brochure generated from CMS content (`php artisan guides:generate`) |
| Investment guide | private-disk PDFs per language; download only through a one-time-issued, hashed, expiring, count-limited token created after a valid form submission |
| Live chat | `conversations` / `messages`; Laravel Reverb WebSockets (`chat.{token}` public-by-secret channel for the visitor, private `admin.chat` for staff); polling fallback |
| Auth & permissions | Sanctum SPA cookie sessions; roles `admin, manager, sales, marketing, accountant, editor` mapped to abilities in `config/permissions.php`, enforced by the `ability:` middleware and exposed to the UI |
| Notifications | database + mail + broadcast notifications for new leads / conversations |
| SEO | `/sitemap.xml` with hreflang alternates, `/robots.txt`, server-side `<title>`/meta/canonical/hreflang/OG injection into the SPA shell for every localized URL |

## Frontend

* `src/App.tsx` routes `/:locale/*` to the public site bundle and `/admin/*` to the dashboard bundle (lazy loaded).
* Localized URL segments: `src/lib/locales.ts` (`PAGE_SEGMENTS`) ⇄ `backend/config/site.php` (`routes`).
* Server state: TanStack Query; forms: react-hook-form + zod; UI strings: i18next namespaces `site` and `admin`
  (`src/i18n/*`), editable content comes from the CMS API.
* 3D hero: React Three Fiber scene of independently animated procedural components driven by a GSAP ScrollTrigger
  progress value; lazy-loaded with a static poster, reduced on mobile and disabled for `prefers-reduced-motion`.
* Arabic: `<html lang="ar" dir="rtl">`, logical CSS properties, mirrored navigation/icons, Madani Arabic font stack.

## Data honesty rules (from the brief)

* No fabricated leads, downloads, clients, projects, testimonials, ROI, occupancy or revenue figures are seeded.
* Dashboard metrics are computed only from database records.
* Tourism figures are official national/regional statistics, stored with year and source, editable in the CMS and
  displayed with a disclaimer that they are market context, not a projection for the project.
