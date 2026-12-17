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

## Logo — ACTION REQUIRED

The official logo files were **not in the repository** when the platform was built, and no vector master was supplied
with the brief. The site therefore uses a **provisional** geometric symbol (three interlocking triangle outlines) with a
text wordmark. This is a placeholder, not a redesign.

To install the official logo:

1. Export the official vector masters (SVG) — do not auto-trace the raster logo; if only a raster exists, have the
   vector master redrawn faithfully by the designer.
2. Copy them to `frontend/public/brand/` with these names: `logo-primary.svg`, `logo-white.svg`, `symbol.svg`,
   `symbol-white.svg`, `favicon.svg`.
3. Set `OFFICIAL_LOGO_INSTALLED = true` in `frontend/src/config/brand.ts` and rebuild.
4. For PDFs, copy `logo-primary.svg` to `backend/storage/app/brand/logo-primary.svg` (used by quotation, invoice and
   investment-guide templates when present).

Rules enforced in code: the `<Logo>` component never stretches (height-driven, `width: auto`), uses the white
monochrome version on dark backgrounds, the symbol-only version for favicon/avatars, and keeps a minimum width of
140 px for the full logo.

## Typography

* **Montserrat** (Latin) — self-hosted through `@fontsource/montserrat` (400/500/600/700). Regular for paragraphs,
  Medium for navigation, SemiBold for headings, Bold for strong headlines.
* **Madani Arabic** (Arabic) — licensed font, **not included**. `@font-face` declarations are ready in
  `frontend/src/styles/index.css` and expect:
  `frontend/public/fonts/madani-arabic/MadaniArabic-Regular.woff2`, `…-Medium.woff2`, `…-Bold.woff2`.
  Until the files are installed, browsers use their own system Arabic font (Geeza Pro on Apple devices, Segoe UI
  on Windows) — no other web font is substituted.
* PDFs (mPDF) need TrueType files: place `MadaniArabic-Regular.ttf` and `MadaniArabic-Bold.ttf` in a directory and set
  `PDF_ARABIC_FONT_DIR` in `backend/.env`. Without them, the PDF engine uses its bundled Arabic-capable font.

Arabic text is never letter-spaced or upper-cased (CSS guards in `index.css`), and every Arabic page sets
`<html lang="ar" dir="rtl">`.

## Imagery

No approved photography was available in the repository. Image fields in the CMS are empty and the website renders
branded architectural line-art placeholders. Upload approved photography in **Admin → Content → Media library** and
assign it to services, projects, page sections and the gallery.
