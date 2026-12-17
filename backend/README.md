# A-FRAME DREAM — backend (Laravel 12)

REST API (`/api/v1`), Sanctum SPA authentication, CMS, CRM, ERP, PDF documents, investment-guide delivery,
Reverb live chat and the SEO server for the React SPA. See `../docs/API.md` for the full contract and
`../docs/ARCHITECTURE.md` for an overview.

## Useful commands

| Command | Purpose |
|---|---|
| `php artisan migrate --seed` | Schema + settings + four-language content + first admin (`ADMIN_EMAIL`/`ADMIN_PASSWORD`) |
| `php artisan db:seed --class=ContentSeeder` | Re-seed content safely (existing admin edits are kept) |
| `php artisan guides:generate [--locale=fr] [--if-missing]` | Build the investment-guide PDFs from CMS content |
| `php artisan invoices:mark-overdue` | Flag unpaid invoices past their due date (scheduled daily) |
| `php artisan guides:prune-links` | Remove old unused guide download links (scheduled weekly) |
| `php artisan reverb:start` | WebSocket server for live chat and notifications |
| `php artisan queue:work` | Sends queued e-mails (lead notifications, guide links, documents) |
| `php artisan test` | Test suite (MySQL `aframedream_test`, see `phpunit.xml`) |

## Layout

```
app/Http/Controllers/Api/Public   localized public endpoints (content, leads, guide, chat)
app/Http/Controllers/Api/Admin    dashboard endpoints (CRM, ERP, CMS, guides, chat, users)
app/Http/Controllers/Web          SPA shell with SEO tags, sitemap.xml, robots.txt
app/Models                        Eloquent models (Concerns: HasTranslations, HasReference, HasLineItems)
app/Services                      lead intake, guide links, dashboard, CSV export, PDF (mPDF) services
config/permissions.php            roles → abilities
config/site.php                   locales, localized routes, guide link policy, PDF fonts
config/cms.php                    page sections and editorial collections
database/seeders/content          seeded copy (fr, ar, en, es)
resources/views/pdf, print, mail  A4 documents, print views, e-mails (RTL for Arabic)
lang/{fr,ar,en,es}                backend strings
```
