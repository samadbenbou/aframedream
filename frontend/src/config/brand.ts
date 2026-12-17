/**
 * Brand configuration.
 * Set OFFICIAL_LOGO_INSTALLED to true once the official SVG masters have been copied to
 * /public/brand (logo-primary.svg, logo-white.svg, symbol.svg, symbol-white.svg, favicon.svg).
 */
export const OFFICIAL_LOGO_INSTALLED = false;

export const BRAND = {
  name: 'A-FRAME DREAM',
  colors: {
    taupe: '#716B63',
    sage: '#B0AE8F',
    ivory: '#F7F5F0',
    charcoal: '#302E2A',
    sand: '#D8CDBA',
  },
  /** Fallbacks only — the live values come from CMS settings (/api/v1/site). */
  contact: {
    email: 'contact@aframedream.ma',
    phone: '+212604537295',
    phoneDisplay: '+212 604-537295',
    whatsapp: '212604537295',
    address: 'Gueliz, Marrakech 40000, Morocco',
  },
  social: {
    handle: '@aframedreamma',
    instagram: 'https://www.instagram.com/aframedreamma/',
    tiktok: 'https://www.tiktok.com/@aframedreamma',
  },
} as const;
