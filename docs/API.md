# A-FRAME DREAM — API contract (v1)

Base path: `/api/v1`. JSON only. Dates are ISO 8601 strings; dates without time are `YYYY-MM-DD`.
Money amounts are decimal **strings** (`"12500.00"`). Locale codes: `fr`, `ar`, `en`, `es`.

* **Locale resolution (public)** — `?locale=xx` → `X-Locale` header → `Accept-Language` → `fr`.
* **Auth (admin)** — Sanctum SPA cookie auth. The SPA calls `GET /sanctum/csrf-cookie`, then sends `X-XSRF-TOKEN`
  (from the `XSRF-TOKEN` cookie) with `credentials: 'include'`. 401 = not logged in, 403 = missing ability.
* **Errors** — `422 {message, errors: {field: [messages]}}`; other errors `{message}`.
* **Pagination** — `?page=&per_page=` (max 100). Paginated responses:
  `{data: [...], meta: {current_page, last_page, per_page, total, from, to}, links: {...}}` (Laravel resource collection).
* **Single resources** — `{data: {...}}`.

## 1. Public endpoints (localized output)

Public endpoints return content **already resolved for the requested locale**. Only entries that are
`status = published` **and** list the locale in `published_locales` are returned (404 otherwise).
Authenticated staff with `cms.manage` may pass `?preview=1` to bypass the published filters (fallback chain applied).

### `GET /site`
```jsonc
{ "data": {
  "locale": "fr", "locales": ["fr","ar","en","es"], "dir": "ltr",
  "company": { "name": "A-FRAME DREAM", "tagline": "…", "description": "…" },
  "contact": { "email": "contact@aframedream.ma", "phone": "+212627204690", "phone_display": "+212 627-204690",
               "whatsapp": "212627204690", "whatsapp_url": "https://wa.me/212627204690", "address": "Gueliz, Marrakech 40000, Morocco",
               "map_url": "https://maps.google.com/?q=…", "opening_hours": "…" },
  "social": { "handle": "@aframedreamma", "instagram": "https://…", "youtube": "https://…", "facebook": "https://…", "tiktok": "https://…", "linkedin": "https://…" },
  "navigation": { "services": [ServiceSummary] },
  "forms": { "budget_options": [Option], "contact_budget_options": [Option], "investment_interests": [Option],
             "privacy_version": "2026-12-01" },
  "seo": { "default_title": "…", "default_description": "…", "og_image": "https://…|null" },
  "realtime": { "enabled": true, "key": "…", "host": "…", "port": 443, "scheme": "https" },
  "routes": { "about": {"fr":"a-propos",…}, … }   // localized URL segments (same as frontend PAGE_SEGMENTS)
}}
```
`Option = { value: string, label: string }`

### `GET /pages/{page}` — page ∈ `home, about, services, projects, investment, blog, contact, quote, guide, privacy, footer`
```jsonc
{ "data": {
  "page": "home",
  "sections": { "hero": Section, "intro": Section, … },   // only active sections published in locale
  "order": ["hero", "intro", …],
  "collections": { "why_choose": [CollectionItem], … },   // collections used by the page (see below)
  "seo": { "title": "…", "description": "…", "image": "url|null" }
}}
```
`Section = { key, content: {eyebrow?, title?, subtitle?, body?, cta_primary?, cta_secondary?, cta_tertiary?, items?: [...] , …}, data: {image?, images?, video?, link?, …} }`
`content.body` is Markdown (headings `##`, paragraphs, `-` lists, `**bold**`, `[link](url)`); no raw HTML.

Collections embedded per page:
* `home` → `why_choose`, `approach_steps`, `stats`, `testimonials` (+ featured services, projects, latest posts, general FAQs in `data.featured_services`, `data.featured_projects`, `data.latest_posts`, `data.faqs`)
* `about` → `team_members`, `why_choose`, `stats`
* `investment` → `project_highlights`, `location_highlights`, `market_indicators`, `market_series`, `investment_features`, `investment_steps`, `team_members` (+ `data.faqs` investment FAQs, `data.gallery` investment gallery)

`CollectionItem = { id, group, title: string|null, body: string|null, data: object }`
* `market_indicators.data = { value: number|string, unit: "M"|"%"|"Md MAD"|…, year: 2025, change?: "+14%", scope: "national"|"marrakech"|"essaouira", source: "…", source_url: "…" }`
* `market_series.data = { unit, chart: "bar"|"line", points: [{label: "2019", value: 12.9}], source, source_url }`

### `GET /services` → `{data: [ServiceSummary]}`
`ServiceSummary = { id, slug, title, subtitle, excerpt, icon, hero_image: url|null, alternates: {fr: slug, ar: slug, en: slug, es: slug} }`

### `GET /services/{slug}` → `{data: ServiceDetail}`
`ServiceDetail = ServiceSummary + { body, benefits: string[], features: [{title, text}], gallery: [Image], faqs: [Faq], related_projects: [ProjectSummary], related_services: [ServiceSummary], seo: Seo }`

### `GET /projects?service=&featured=1` → `{data: [ProjectSummary]}`; `GET /projects/{slug}` → `{data: ProjectDetail}`
`ProjectSummary = { id, slug, title, summary, location, year, cover_image, service: {id, slug, title}|null, alternates }`
`ProjectDetail = ProjectSummary + { body, gallery: [Image], facts: [{label, value}], related: [ProjectSummary], seo }`

### `GET /blog?category=slug&page=` → paginated `[PostSummary]`; `GET /blog/categories`; `GET /blog/{slug}`
`PostSummary = { id, slug, title, excerpt, cover_image, published_at, reading_minutes, category: {slug, name}|null, author: string|null, alternates }`
`PostDetail = PostSummary + { body, related: [PostSummary], seo }`

### `GET /faqs?context=general|investment|service&service_id=` → `{data: [Faq]}` — `Faq = { id, question, answer }`
### `GET /gallery?collection=home|investment&category=` → `{data: [GalleryItem]}`
`GalleryItem = { id, type: "image"|"video", url, video_url, caption, alt, category }` — `Image = { url, alt }`
### `GET /collections/{group}` → `{data: [CollectionItem]}`

### `POST /leads` (contact form, quote request, meeting request, investment contact)
Request:
```jsonc
{ "source": "contact_form" | "quote_request" | "meeting_request" | "investment_contact",
  "full_name": "…", "email": "…", "phone": "…",          // phone required except contact_form
  "country": "MA", "city": "…", "service_id": 3, "project_location": "…", "budget_range": "option value",
  "investment_interest": "option value", "message": "…", "preferred_meeting_at": "2027-01-10T10:00",
  "locale": "fr", "consent": true, "privacy_version": "2026-12-01", "page_url": "…", "utm": {…},
  "website": "" }   // honeypot — must be empty
```
Response `201 { data: { reference: "LD-2026-00012", message: "localized thank-you text" } }`.
Investor sources (`investment_contact`, `investment_guide`) create leads with `type = investor`.
A repeat identical submission (same email + source within 10 min) updates the existing lead instead of duplicating it.

### GET / POST /email/{token}
Page behind the unsubscribe link of e-mails to clients and visitors (HTML). GET shows a button and changes nothing; POST unsubscribes (also the
one-click button of mail programs), POST with `action=subscribe` undoes it. Guide links, quotations and invoices are then not e-mailed (422 for documents).

### `POST /investment-guide/request`
Request: `{ full_name, email, phone, country, locale, budget_range?, investment_interest?, message?, consent: true, privacy_version, send_email?: bool (default true), page_url?, utm?, website: "" }`
Response `201`:
```jsonc
{ "data": { "reference": "LD-2026-00013",
  "download_url": "https://…/api/v1/investment-guide/download/{token}" | null,   // null if no guide uploaded yet
  "expires_at": "…", "max_downloads": 5,
  "guide": { "title": "…", "locale": "fr", "size": 2483921, "version": "1.0" } | null,
  "emailed": true, "message": "…" } }
```
### `GET /investment-guide/availability` → `{data: {available: bool, locales: ["fr","en"]}}`
### `GET /investment-guide/download/{token}` → streams the PDF (`Content-Disposition: attachment`). The country given in the form (`App\Support\InvestorRegion`: gulf, europe, america, morocco) decides which questions it answers, in the language asked for; other countries get the general guide. The questions are the FAQs of the contexts `investment_{region}`. A regional PDF is made at its first download and made again after the guides are generated. An uploaded PDF is served as it is. 410 if expired or exhausted, 404 if unknown.

### Support tickets (client)
* `POST /support/tickets` `{full_name, email, phone?, category: question|defect|maintenance|billing|other, subject, message, consent: true, privacy_version, website: ""}` → `201 {data: {reference, token}}`
* `GET /support/tickets/{token}` → `{data: {reference, subject, category, status, created_at, messages: [{id, mine, body, created_at}]}}`, without internal notes; `POST …/messages` `{body}` answers and reopens the ticket. The token is the only key: the website shows the ticket at `/{locale}/support/{token}`.

### Booking an appointment
* `GET /booking?moving={token}` → `{data: {open, duration, places: [phone|video|office|site], timezone, days: {"2027-01-11": ["…Z", …]}}}`: free start times. Closed until it is turned on in the dashboard.
* `POST /booking` `{starts_at, place, topic?: project|investment, full_name, email, phone, message?, code?, locale, consent: true, privacy_version, page_url?, utm?, website: ""}` → `201 {data: {reference, token, video_link, emailed}}`; `422` on `starts_at` when the time has just been taken. It creates a lead, and an event in the calendar of the person who is free. A video appointment gets its own Jitsi Meet room, unless `video_link` is set in the booking settings. The visitor and the host get an e-mail with the link and a calendar file, again when it is moved or cancelled.
* `GET /booking/{token}` → `{data: {reference, status: booked|cancelled, place, starts_at, ends_at, where, video_link, with, can_change}}`; `POST …/move` `{starts_at}`; `POST …/cancel`; `GET …/calendar.ics`. The page is `/{locale}/{booking}/{token}`, kept out of search engines.
* `POST /leads`, the guide request and the booking accept `code`: a promo code or a client's referral code. Links with `?ref=CODE` fill it in.

### Signing a contract (client, supplier or member of staff)
* `GET /signature/{token}` → `{data: {reference, title, locale, status: sent|signed|declined|cancelled|expired, signer_name, body, hash, expires_on, company, signed_at, signed_name, company_signed_at}}`; the first visit is recorded. `404` for a draft.
* `POST /signature/{token}` `{name, signature: "data:image/png;base64,…", consent: true, hash}`: `409` if the text is not the one that was read (`hash`) or the contract is no longer waiting; `POST …/decline` `{reason?}`; `GET …/pdf`. The page is `/{locale}/signature/{token}`, kept out of search engines.
* This is a simple electronic signature: name, drawing, time, IP address, browser and SHA-256 of the text are kept. It is not a qualified signature.

### Business cards
* `GET /cards/{token}` → `{data: {full_name, job_title, phone, email, has_photo}}` with only what was chosen for the card; `GET …/photo`; `GET …/contact.vcf`. The page is `/{locale}/card/{token}`. Turning a card off makes its address and QR code stop working.

### Live chat (visitor)
* `POST /chat/conversations` `{ name?, email?, phone?, locale, message, page_url?, website: "" }` → `201 {data: {token, conversation: ChatConversation, messages: [ChatMessage]}}`
* `GET /chat/conversations/{token}` → `{data: {conversation, messages}}`
* `POST /chat/conversations/{token}/messages` `{body}` → `201 {data: ChatMessage}`
* `POST /chat/conversations/{token}/read`
* Realtime: public channel **`chat.{token}`**, event **`message.sent`** payload `{message: ChatMessage}` (token is a 48-char secret; never listed).

`ChatMessage = { id, sender_type: "visitor"|"staff"|"system", body, author: string|null, created_at }`
`ChatConversation = { id, status, visitor_name, locale, created_at, last_message_at }`

## 2. Authentication
* `POST /auth/login` `{email, password, remember?}` → `{data: AuthUser}` (session cookie)
* `POST /auth/logout`, `GET /auth/me` → `{data: AuthUser}`, `PUT /auth/me` `{name, phone, locale, theme, notify_new_leads}`, `PUT /auth/password` `{current_password, password, password_confirmation}`

`AuthUser = { id, name, email, role, phone, job_title, locale, theme, avatar_url, notify_new_leads, abilities: string[], last_login_at }`

## 3. Admin endpoints (`/admin/*`, auth + ability)

### Meta & dashboard
* `GET /admin/meta` → `{data: { roles, abilities, lead: {types, sources, statuses}, client_project_statuses, quotation_statuses, invoice_statuses, payment_methods, units, tax_rates, currencies, faq_contexts, gallery_categories, collections: {group: {label, data}}, pages: {page: [sectionKeys]}, countries: [{code, name}], services: [{id, title}], users: [{id, name, role}], defaults: {currency, tax_rate, quote_validity_days, payment_terms_days} }}`
* `GET /admin/dashboard?months=12` → all numbers computed from database records:
```jsonc
{ "data": {
  "kpis": { "total_leads", "new_leads", "new_leads_7d", "active_clients", "investment_inquiries", "guide_downloads_30d",
            "guide_downloads_total", "pending_quotations", "accepted_quotations", "invoices_total", "paid_invoices",
            "outstanding_amount": "…", "revenue_paid_year": "…", "active_projects", "unread_conversations" },
  "currency": "MAD",
  "charts": {
    "leads_over_time": [{ "month": "2026-01", "total": 0, "investor": 0, "client": 0 }],
    "lead_sources": [{ "source": "contact_form", "total": 0 }],
    "quotations_monthly": [{ "month": "2026-01", "count": 0, "amount": "0.00", "accepted": 0 }],
    "invoice_revenue": [{ "month": "2026-01", "invoiced": "0.00", "paid": "0.00" }],
    "service_demand": [{ "service_id": 1, "service": "Wooden Construction", "total": 0 }],
    "investment_inquiries": [{ "month": "2026-01", "guide": 0, "contact": 0 }]
  },
  "recent_leads": [LeadSummary], "recent_conversations": [ConversationSummary] } }
```
* `GET /admin/search?q=` → `{data: {leads: [...], clients: [...], quotations: [...], invoices: [...], services: [...], posts: [...]}}` (max 5 each, `{id, title, subtitle, url}` where url is the admin route)
* `GET /admin/notifications` → `{data: [{id, type, data: {title, body, url, kind}, read_at, created_at}], meta: {unread}}`; `POST /admin/notifications/{id}/read`; `POST /admin/notifications/read-all`

### CRM
* `GET /admin/leads?search=&status=&type=&source=&country=&locale=&budget_range=&service_id=&assigned_to=&date_from=&date_to=&sort=-created_at&page=&per_page=` → paginated `Lead`
* `GET /admin/leads/export?…same filters` → `text/csv` (UTF-8 BOM, `;`-separated for Excel FR)
* `GET /admin/leads/{id}` → `Lead` with `activities`, `guide_downloads`, `quotations`, `conversations`
* `POST /admin/leads`, `PUT /admin/leads/{id}` (status change and assignment create activities automatically), `DELETE`
* `POST /admin/leads/{id}/activities` `{type, body, occurred_at?}`
* `POST /admin/leads/{id}/convert` `{type?, company_name?, address?, ice?}` → creates or links `Client`, returns `{data: Client}`

`Lead = { id, reference, type, source, status, full_name, email, phone, country, city, locale, service: {id,title}|null, project_location, budget_range, budget_label, investment_interest, message, preferred_meeting_at, assigned_to: {id,name}|null, client_id, consent_at, privacy_version, page_url, utm, meta, last_contacted_at, created_at, updated_at }`

* Clients: `GET/POST /admin/clients`, `GET/PUT/DELETE /admin/clients/{id}` (`?search=&type=&country=`). Show includes `projects`, `quotations`, `invoices`, `leads`, `stats {quoted, invoiced, paid, balance}`.
`Client = { id, reference, type, name, company_name, display_name, email, phone, country, city, address, ice, tax_id, locale, notes, created_at }`
* Client projects: `GET/POST /admin/client-projects`, `GET/PUT/DELETE /admin/client-projects/{id}` (`?status=&client_id=`)
`ClientProject = { id, reference, name, client: {id, display_name}, service: {id,title}|null, manager: {id,name}|null, location, status, start_date, end_date, budget, currency, progress, description }`

### ERP — quotations & invoices
* `GET /admin/quotations?search=&status=&client_id=&date_from=&date_to=` → paginated
* `POST /admin/quotations` / `PUT /admin/quotations/{id}`:
```jsonc
{ "client_id": 1, "lead_id": null, "client_project_id": null, "locale": "fr", "currency": "MAD",
  "issue_date": "2026-12-17", "valid_until": "2027-01-16", "subject": "…", "notes": "…", "terms": "…",
  "items": [{ "description": "…", "details": "…", "quantity": 1, "unit": "m2", "unit_price": 1500, "discount_percent": 0, "tax_rate": 20 }] }
```
  Totals are always computed server-side. Only `draft` and `sent` quotations can be edited.
* `POST /admin/quotations/{id}/status` `{status: sent|accepted|rejected|expired}`; `POST …/duplicate`; `POST …/send` `{email?, message?}` (emails the PDF)
* `POST /admin/quotations/{id}/convert` → creates a draft `Invoice` from the quotation, marks quotation `converted`, returns `{data: Invoice}`
* `GET /admin/quotations/{id}/pdf?download=1` → `application/pdf` (A4, mPDF, RTL for `ar`); `GET …/print` → A4 HTML page that auto-opens the print dialog
* Invoices: same pattern. Drafts have `number = null`; `POST /admin/invoices/{id}/issue` assigns `FAC-YYYY-NNNN` (gap-free) and locks the content. `POST …/cancel`. `POST …/send`.
* `POST /admin/invoices/{id}/payments` `{amount, method, paid_at, reference?, notes?}`; `DELETE /admin/payments/{id}` → status recalculated (`issued → partially_paid → paid`, `overdue` when past due).

`Quotation = { id, number, status, locale, currency, client: Client, lead_id, client_project: {id,name}|null, issue_date, valid_until, subject, notes, terms, items: [LineItem], subtotal, discount_total, tax_total, total, tax_breakdown: [{rate, base, tax}], sent_at, accepted_at, invoice_id, created_by: {id,name}, created_at }`
`Invoice = { …same…, due_date, amount_paid, balance_due, payments: [Payment], quotation: {id, number}|null, issued_at, paid_at }`
`LineItem = { id, description, details, quantity, unit, unit_price, discount_percent, tax_rate, line_total }`
`Payment = { id, amount, method, paid_at, reference, notes, recorded_by: {id,name}|null }`

### Suppliers & supplier invoices (`purchases.view` / `purchases.manage`)
* `GET/POST /admin/suppliers`, `GET/PUT/DELETE /admin/suppliers/{id}` (`?search=&category=&active=0|1`). Show adds `invoices` and a top-level `totals`. A supplier with invoices cannot be deleted. `bank_name` and `bank_rib` are only returned with `purchases.manage`.
* `GET /admin/supplier-invoices?search=&status=open|overdue|unpaid|partially_paid|paid|cancelled&supplier_id=&client_project_id=&date_from=&date_to=` → paginated, plus `totals: [{currency, invoiced, paid, balance, overdue}]` for the filtered list (cancelled excluded, one row per currency)
* `POST /admin/supplier-invoices`, `GET/PUT …/{id}` `{supplier_id, supplier_number, client_project_id?, subject?, currency, issue_date, due_date?, subtotal, tax_total, notes?}` — `total` is computed; `due_date` defaults to the supplier's payment terms; `supplier_number` is unique per supplier
* `POST …/{id}/cancel` (refused once a payment exists); `POST …/{id}/attachment` multipart `{file}` (PDF, JPG, PNG, WebP ≤ 15 MB); `GET …/{id}/attachment`
* `POST …/{id}/payments` `{amount, method, paid_at, reference?, notes?}`; `DELETE /admin/supplier-payments/{id}`

### Team (`team.view` / `team.manage`)
* `GET /admin/team-members?search=&department=&status=&contract_type=&client_project_id=`; `POST`; `PUT|DELETE /admin/team-members/{id}`
`TeamMember = { id, reference, full_name, job_title, department, contract_type, status, email, phone, city, address, national_id, cnss_number, hire_date, end_date, pay_amount, pay_period, emergency_contact, notes, user: {id, name, role}|null, projects: [{id, name, status}] }` — write `user_id` and `project_ids`.

### Appointments (`crm.view`; opening hours: `planning.manage`)
* `GET /admin/appointments?when=upcoming|past|cancelled&search=` → paginated. An appointment follows its calendar event: move or delete the event and the client's page changes.
* `GET|PUT /admin/booking-settings` `{enabled, duration, notice_hours, horizon_days, places, video_link, hours: {"1": [["09:00","12:00"]]}, closed: ["2027-01-11"], host_ids}`. Hours are in the company's time zone, days are 1 (Monday) to 7. Calendar events and approved leave are taken out.

### Promo codes (`quotes.view` / `quotes.manage`)
* `GET /admin/coupons?search=`; `POST`; `PUT|DELETE /admin/coupons/{id}` `{code, label, type: percent|amount, value, currency, starts_on, ends_on, max_uses, is_active, client_id}`; `GET /admin/coupons/check?code=&client_id=&currency=&date=` → `422` with the reason when it cannot be used.
* Quotations and invoices take `coupon_code` and return `coupon: {code, type, value, discount}|null`. The discount applies before VAT, shared between the lines, and is part of `discount_total`.

### Referrals (`crm.view` / `crm.manage`)
* `POST /admin/clients/{id}/referral-code`; `GET /admin/referrals?status=pending|earned|paid|cancelled&client_id=&search=` → paginated, plus `owed: [{currency, total}]`; `PUT /admin/referrals/{id}` `{reward, currency, cancelled, notes}`; `POST …/pay` `{reward, currency, paid_on, method, add_expense}`. The usual reward is the setting `referrals.reward`.

### Client sheets
* `GET /admin/clients/{id}/pdf`: A4 sheet with a QR code that opens the client in the dashboard. `GET /admin/clients/matches?email=&phone=&ice=` → clients that already have one of them. Business cards are read on the device: no picture is sent to the server.

### Calendar and tasks (`planning.use`; `planning.manage` also sees and edits everyone's tasks and shared events)
* `GET /admin/calendar?from=&to=&mine=` (100 days at most) → `{data: {events: [CalendarEvent], tasks: [Task], dates: [{kind: lead_meeting|invoice_due|supplier_due, id, at, title, url}]}}`. `dates` holds only what the reader's role may see. Timed records up to a day outside the period are included, because the reader's time zone is not known.
* `POST /admin/calendar-events`; `GET|PUT|DELETE /admin/calendar-events/{id}`. Send the whole event: `{title, type, all_day, starts_at, ends_at, location?, description?, is_private?, reminder_minutes?, participant_ids?, client_id?, lead_id?, client_project_id?}`. Times carry their offset; all-day events use `YYYY-MM-DD`, last day included. The creator is the only participant when `participant_ids` is missing. Private events are visible to their creator and participants only, whatever the role.
* `GET /admin/tasks?search=&status=todo|in_progress|done|open&assigned_to=me|none|{id}&priority=&overdue=1&client_id=&lead_id=&client_project_id=`; `POST`; `GET|PUT|DELETE /admin/tasks/{id}`. People see the tasks they created or received; the person who received a task can change only its `status`.
* Both carry `can_edit`. `client`, `lead` and `client_project` are only sent to, and only accepted from, people with `crm.view`.
* Event reminders are created when a participant's dashboard asks for its notifications (every minute while open). `tasks:notify-due` announces the tasks due today, once a day.

### Notifications on phones and computers (any signed-in user)
* `GET /admin/push` → `{data: {public_key, devices: [{id, device, hash, created_at}]}}`; `POST` `{endpoint, keys: {p256dh, auth}}` (the browser's own subscription; only the push services of Google, Mozilla, Microsoft and Apple are accepted); `POST …/forget` `{endpoint}`; `DELETE …/{id}`; `POST …/test` → `{sent}`.
* Everything that appears in `GET /admin/notifications` is also pushed, plus messages between staff. The key pair is made on first use and kept, encrypted with `APP_KEY`, in the setting `push.keys`: changing `APP_KEY` signs every device off.
* Event reminders go out when the site or the dashboard receives a visit, at most once a minute. With no visit at all, they wait for the next one.
* The dashboard is installable: `/admin.webmanifest` and `/admin-sw.js`. Nothing is kept offline.

### Messages between staff (`messages.use`)
Only the members of a conversation can open it, whatever their role; for everyone else it answers 404. There is no socket on the live site: the dashboard polls.
* `GET /admin/badges` (any signed-in user) → `{data: {messages, tickets}}`: unread messages and tickets to answer
* `GET /admin/staff-threads`; `POST` `{user_ids, name?}` — one person and no name returns the existing conversation of that pair, or creates it; otherwise a group
* `GET /admin/staff-threads/{id}?limit=` → conversation, `messages` (oldest first), `has_older`; `PUT` `{user_ids, name?}` (its author, groups only); `POST …/leave` (groups only)
* `POST …/{id}/messages` `{body}`; `POST …/{id}/read` `{message_id}` marks everything up to that message as read; `DELETE /admin/staff-messages/{id}` empties one's own message for everyone

### Expenses (`expenses.view` / `expenses.manage`)
* `GET /admin/expenses?search=&status=pending|approved|refused|reimbursed|to_reimburse&category=&team_member_id=&client_project_id=&date_from=&date_to=` → paginated, plus `totals: [{currency, spent, pending, to_reimburse}]`; `POST`; `GET|PUT|DELETE /admin/expenses/{id}`
* An expense with a `team_member_id` was paid by that person and has to be paid back; without one, the company paid it.
* `POST …/{id}/decide` `{status: approved|refused, note?, tax_total?}`; `POST …/{id}/reimburse` `{paid_at, method}`; `GET|POST …/{id}/receipt` (multipart `file`)
* Staff ask for their own refunds from My space: `POST /admin/my-space/expenses` (multipart, with `file`), `DELETE …/{id}` while pending, `GET …/{id}/receipt`

### Accounting (`accounting.view`)
* `GET /admin/accounting?from=&to=` → sales, purchases, expenses, result, cash, open balances, VAT on payments and on invoices, months, categories and projects. All computed from the documents, in the main currency only.
* `GET /admin/accounting/export?from=&to=` → CSV journal for the accountant. Account numbers are in `backend/config/accounting.php`; an accountant must check them, and the VAT treatment, before they are used in a return.

### Leave, documents and cards (`team.view` to read, `team.manage` to change)
* `GET /admin/leave-requests?status=&team_member_id=&year=` → a page of requests, plus `balances: [{id, full_name, year, allowance, taken, pending, left}]` (annual leave of that year); `POST` `{team_member_id, type, starts_on, ends_on, reason?, days?, approved?}`; `POST …/{id}/decide` `{status: approved|refused|cancelled, note?, days?}`
* Days are counted without Sundays; public holidays are not deducted, so `days` can be corrected. Approved leave appears in the calendar of those who have `team.view`.
* `POST|DELETE|GET /admin/team-members/{id}/photo`; `PUT …/card` `{enabled, card_phone?, card_email?}`; `GET|POST …/documents` (multipart `file, type, expires_on?, is_shared?`); `GET|PUT|DELETE /admin/team-documents/{id}`

### My space (any signed-in user linked to a staff record)
* `GET /admin/my-space?year=` → `{data: null | {member, balance, leaves, documents, expenses}}` (documents marked as shared only); `POST …/leave`; `POST …/leave/{id}/cancel` while it is pending; `GET …/documents/{id}`

### Contracts
* `contracts.view` / `contracts.manage` cover contracts with clients, suppliers and others; employment contracts need `team.view` / `team.manage` instead.
* `GET /admin/contracts?search=&status=&kind=&client_id=&team_member_id=`; `POST`; `GET|PUT|DELETE /admin/contracts/{id}`; `POST …/send` (the text is then frozen), `…/cancel`, `…/duplicate`, `…/sign` `{signature}` (for the company); `GET …/pdf`
* `GET|POST /admin/contract-templates`, `PUT|DELETE …/{id}`. `{{name}}`, `{{project}}` and the other `fields` returned by the list are filled in when a draft is saved; unknown ones become dots when it is sent.

### Support tickets (`tickets.manage`)
* `GET /admin/tickets?search=&status=active|open|in_progress|waiting|resolved&category=&priority=&assigned_to=me|none|{id}&client_id=`; `POST` `{subject, name, message, email?, phone?, locale?, category?, priority?, assigned_to?, client_id?, client_project_id?}` (`message` is kept as an internal note); `GET|PUT|DELETE /admin/tickets/{id}`
* `POST …/{id}/messages` `{body, is_internal?}` — a reply sets the status to `waiting` and assigns an unassigned ticket to its author; an internal note changes nothing and is never sent to the client's page
* `public_path` is the client's page. Whoever has it can read and answer the ticket. No e-mail is sent.

### CMS (admin) — raw translations
Admin CMS endpoints return translatable fields as objects `{fr, ar, en, es}` plus `published_locales: string[]`, `status`,
and `translation_status: {fr: bool, ar: bool, en: bool, es: bool}` (title present).
* `services`, `projects`, `blog-posts`, `blog-categories`, `faqs`, `gallery-items` — standard REST (`GET` list paginated with `?search=&status=`, `POST`, `GET {id}`, `PUT {id}`, `DELETE {id}`)
* `GET /admin/collections` → groups with labels & counts; `GET /admin/collections/{group}`; `POST /admin/collections/{group}`; `PUT|DELETE /admin/collection-items/{id}`
* `POST /admin/reorder` `{type: services|projects|faqs|gallery-items|collection-items|page-sections|blog-categories, ids: [3,1,2]}`
* `GET /admin/pages` → `{data: [{page, sections: [keys], count}]}`; `GET /admin/pages/{page}` → `{data: [PageSectionAdmin]}`; `PUT /admin/page-sections/{id}` `{content: {fr: {...}}, data, is_active, published_locales}`
* `GET /admin/media?folder=&search=`; `POST /admin/media` (multipart `file`, `folder`) → `{data: {id, url, path, mime, size, width, height}}`; `DELETE /admin/media/{id}`
* Image fields in CMS store either a media path relative to the public disk (`media/2026/12/x.jpg`) or an absolute URL. Public API always returns absolute URLs.

### Settings
* `GET /admin/settings` → `{data: {key: {value, group, is_translatable}}}`; `PUT /admin/settings` `{settings: {key: value}}`
Keys: `contact.email, contact.phone, contact.phone_display, contact.whatsapp, contact.address (tr), contact.map_url, contact.opening_hours (tr), social.instagram, social.youtube, social.facebook, social.tiktok, social.linkedin, social.handle, company.name, company.tagline (tr), company.description (tr), company.legal_name, company.legal_form, company.capital, company.ice, company.rc, company.if, company.patente, company.cnss, company.address, company.bank_name, company.bank_rib, company.bank_swift, documents.currency, documents.tax_rate, documents.quote_validity_days, documents.payment_terms_days, documents.quote_terms (tr), documents.invoice_terms (tr), documents.footer_note (tr), privacy.version, referrals.reward, seo.default_title (tr), seo.default_description (tr), seo.og_image`

### Photo of a person
* `POST /auth/me/photo` multipart `{photo}` and `DELETE /auth/me/photo` → the signed-in user. The photo is that of the linked staff record when there is one, so both always show the same.
* `GET /admin/users/{id}/photo`: for any signed-in staff account; the address is in `avatar_url` (users, `meta.users`) and `photo_url` (private conversations).

### Assistant
* `GET /assistant/key` (public) → `{data: {public_key}}`: public half of the Ed25519 key that signs requests to the Worker (`workers/assistant`). The private half is kept, encrypted with `APP_KEY`, in the setting `assistant.keys`.
* `POST /admin/assistant` `{messages: [{role: user|assistant, content}] ≤ 12}` → `{data: {reply, action}}`. `action` is null or one of `{type: event, title, starts_at, ends_at, kind, location}`, `{type: task, title, due_date, priority}`, `{type: quote, subject, items: [{description, details, quantity, unit, unit_price}]}`, `{type: open, url}`. Nothing is saved: the dashboard opens a filled form.
* `POST /admin/assistant/lines` `{description, locale}` → `{data: {items}}` (abilities `quotes.manage` or `invoices.manage`)
* `POST /admin/assistant/transcribe` multipart `{audio: WAV ≤ 3 MB}` → `{data: {text}}`
* The model only receives what the person may open, without phone numbers or e-mail addresses. Limits in `config/assistant.php` (429); 503 with a message when the free allowance of the day is used up or the service does not answer. `meta.assistant` tells whether it is turned on.

### Investment guides
* `GET /admin/investment-guides` → `{data: [{id, locale, title, version, original_name, size, is_active, download_count, links_issued, uploaded_by, created_at}]}`
* `POST /admin/investment-guides` multipart `{file (PDF ≤ 50 MB), locale, title, version, is_active}`; `PUT …/{id}` `{title, version, is_active, locale}`; `POST …/{id}/replace` multipart `{file, version?}`; `DELETE …/{id}`; `GET …/{id}/file` (admin preview)
* `GET /admin/investment-guides-stats?date_from=&date_to=&country=&locale=&budget_range=` →
  `{data: {totals: {requests, leads, links_issued, downloads, unique_downloaders, conversion_rate, emailed}, by_month: [{month, requests, downloads}], by_country: [{country, total}], by_locale: [{locale, total}], by_budget: [{budget_range, label, total}], converted_to_client: n}}`

### Live chat (staff)
* `GET /admin/conversations?status=open|closed&search=` → `[{id, visitor_name, visitor_email, locale, status, unread_for_staff, last_message_at, latest_message, assigned_to, lead_id}]`
* `GET /admin/conversations/{id}` → conversation + messages; `PUT` `{status, assigned_to}`; `POST …/messages` `{body}`; `POST …/read`; `POST …/lead` creates a CRM lead (`source = chat`)
* Realtime: private channel **`admin.chat`** (ability `chat.use`), events `message.sent {conversation_id, message}` and `conversation.updated {conversation}`;
  private channel **`App.Models.User.{id}`** for notifications (`Illuminate\Notifications\Events\BroadcastNotificationCreated`).

### Users (`users.manage`)
`GET/POST /admin/users`, `PUT/DELETE /admin/users/{id}` — `{name, email, role, phone, job_title, locale, is_active, password?}`

## 4. Web routes (non-API)
* `GET /sitemap.xml` — localized URLs with `xhtml:link rel="alternate" hreflang` for every published page/service/project/post.
* `GET /robots.txt`
* `GET /{any}` — serves the built SPA `index.html` with server-rendered `<title>`, meta description, canonical,
  hreflang alternates, Open Graph tags and `<html lang dir>` for the requested localized URL.
