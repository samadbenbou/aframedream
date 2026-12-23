# Brand implementation notes

The official A-FRAME DREAM identity (logo + Brand Guidelines PDF) is the reference for every screen and document.

## Colours (exact values)

| Token | HEX | Tailwind class | Usage |
|---|---|---|---|
| Architectural Taupe | `#716B63` | `taupe` | Primary — buttons, eyebrows, icons |
| Muted Sage | `#B0AE8F` | `sage` | Secondary accent — rules, highlights, charts |
| Warm Ivory | `#F7F5F0` | `ivory` | Main background |
| Charcoal | `#302E2A` | `charcoal` | Text and contrast |
| Natural Sand | `#D8CDBA` | `sand` | Secondary backgrounds |

Derived tints (same hues) are defined in `frontend/src/styles/index.css` (`taupe-dark`, `sage-light`, `sand-light`, `line`, `night*` for the admin dark mode).
PDF documents use the same palette (`backend/resources/views/pdf`).

## Public website look (December 2026)

The owner asked for a new, modern template with a glass blur effect on the inputs. The palette above now applies to the
dashboard and the PDFs; the public website (`frontend/src/site`) uses its own tokens from `index.css`:

| Token | HEX | Usage |
|---|---|---|
| `ink` / `ink-2` | `#0B1614` / `#13231F` | Page background, raised surfaces, text on the accent |
| `mist` / `mist-dim` | `#F0F5F2` / `#B9C7C1` | Text, secondary text |
| `glow` | `#FFB95E` | The only accent (a lit cabin window): main buttons, selected state, icons |

* Font: **Outfit** (Latin), self-hosted. Arabic is unchanged.
* `field` is the frosted input. It blurs what is behind it, so a form always sits on a photo: wrap it in `PhotoPanel`.
  Do not put a blurred element inside another blurred element, because the inner one then has nothing to blur.
* `glass` is a card on the page, `glass-blur` a panel over a photo, `pill` a filter button.
* `SiteApp` puts the class `site` on `<html>`; base styles are scoped to it, so the dashboard keeps its own look.
* The website uses the white logo everywhere, because the whole site is dark.

## Logo

The official logo is the owner's artwork, taken from the A-FRAME DREAM reference site
(aframedream.framer.website) as two-colour PNGs (taupe `#6D6155`, sage `#AFA584`, transparent background). It is used
as supplied — nothing was redrawn or re-typeset.

| File (`frontend/public/brand/`) | Origin | Use |
|---|---|---|
| `logo-primary.png` (846×232) | official horizontal logo, unchanged | header, admin, light backgrounds |
| `logo-stacked.png` (560×649) | official stacked logo, unchanged | JSON-LD organisation logo, large placements |
| `symbol.png` (486×422) | cropped from the stacked logo | collapsed sidebar, chat avatar, loader |
| `*-white.png` | same artwork filled white — the treatment the owner uses on the Investment Guide cover | footer, login, dark mode, PDFs on charcoal |
| `favicon-32.png`, `apple-touch-icon.png`, `icon-512.png` | symbol on ivory; strokes slightly thickened so the hairline symbol stays legible at 16–32 px | browser tab, home screen |

PDF templates use `backend/resources/brand/*.png` (same files) through `App\Services\Pdf\Brand`.

**Recommended:** ask the designer for the vector masters (SVG). Then export them with the same base names, drop them
in `frontend/public/brand/` and change the extensions in `LOGO_FILES` (`frontend/src/config/brand.ts`); for PDFs copy
them to `backend/storage/app/brand/` (`logo-primary.svg`, `logo-primary-white.svg`, `symbol.svg`,
`symbol-white.svg`) — they override the PNGs automatically. A designer-made favicon can replace the derived one.

Rules enforced in code: `<Logo>` is height-driven (`width: auto`, never stretched), uses the white version on dark
backgrounds and the symbol alone only where the full logo cannot fit.

## Typography

* **Montserrat** (Latin) — self-hosted through `@fontsource/montserrat` (400/500/600/700). Regular for paragraphs,
  Medium for navigation, SemiBold for headings, Bold for strong headlines.
* **Madani Arabic** (Arabic) — licensed font, **not included**. `@font-face` declarations are ready in
  `frontend/src/styles/index.css` and expect:
  `frontend/public/fonts/madani-arabic/MadaniArabic-Regular.woff2`, `…-Medium.woff2`, `…-Bold.woff2`.
  Until the files are installed, browsers use their own system Arabic font (Geeza Pro on Apple devices, Segoe UI
  on Windows) — no other web font is substituted.
* PDFs (mPDF) need TrueType files: place `MadaniArabic-Regular.ttf` and `MadaniArabic-Bold.ttf` in a directory and set
  `PDF_ARABIC_FONT_DIR` in `backend/.env`. PDFs then use it in every language.
  Without them, Latin text uses Montserrat and Arabic the PDF engine's bundled font. The font is commercial and this
  repository is public: never commit the files.

Arabic text is never letter-spaced or upper-cased (CSS guards in `index.css`), and every Arabic page sets
`<html lang="ar" dir="rtl">`.

## Imagery

The seeded imagery comes from the owner's reference site (`backend/database/seeders/assets/media`, converted to
WebP): A-frame renders, an interior, and the two founders' portraits. `MediaSeeder` copies them to the public disk,
registers them in **Admin → Content → Media library** and fills image fields that are still empty (it never replaces
an image chosen in the admin). The renders are concept visuals — they are captioned as such in the gallery and are not
presented as completed projects. Pools and landscaping have no approved imagery yet and keep the branded
line-art placeholders until photography is uploaded.
