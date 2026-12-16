# A-Frame Dream — Website

A multilingual React + Vite website for A-Frame Dream, presenting construction and outdoor services in Morocco alongside a dedicated A-Frame tourism investment concept.

## Stack
- React 18 + Vite
- React Router
- Lucide icons
- Responsive CSS design system
- Four interface languages: French, English, Arabic (RTL), Spanish

## Run locally
1. Install Node.js 20 or newer.
2. Open a terminal in `frontend`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open the local URL shown by Vite.

## Routes
- `/` — home
- `/services` — seven service categories
- `/projects` — portfolio placeholder
- `/invest` — tourism investment concept, Morocco tourism indicators, investor guide download and enquiry form
- `/about` — company introduction
- `/contact` — project enquiry form

## Deployment
For Vercel, import this repository and set the project Root Directory to `frontend`. Framework: Vite. Build command: `npm run build`. Output directory: `dist`.

## Important prototype limitations
- Contact and investor forms currently open a prefilled email using the visitor's email application. They do not store enquiries in a database or send them directly.
- Investor guides are downloadable HTML documents which can be printed or saved as PDF from the browser. They are introductory documents, not financial offers.
- The `/admin` route and any dashboard features are not included in this public website build. A production admin requires a Laravel API, database, authentication, authorization, validation and secure file storage.
- Tourism indicators are national market context and do not guarantee occupancy, revenue or returns for a specific cabin project.
- Images currently use remote Unsplash URLs as visual placeholders. Replace them with approved A-Frame Dream photography and brand assets before final production.
- Add the approved master logo and Madani Arabic font files under `frontend/public/brand/` when supplied.

## Tourism data source
Morocco Ministry of Tourism — [Key figures](https://mtaess.gov.ma/fr/chiffres-cles/). The investor page references 2025 national arrivals, classified accommodation overnight stays and travel receipts.
