/**
 * Official logo files in /public/brand. They are the owner's artwork (exported from the A-FRAME DREAM reference
 * site): the horizontal and stacked logos as supplied, the symbol cropped from the stacked logo, and white versions
 * (same artwork, filled white) for dark backgrounds. When vector masters are available, export them with the same
 * names as .svg and change the extensions here — nothing else needs to change.
 */
export const LOGO_FILES = {
  horizontal: { primary: '/brand/logo-primary.png', white: '/brand/logo-primary-white.png', width: 846, height: 232 },
  stacked: { primary: '/brand/logo-stacked.png', white: '/brand/logo-stacked-white.png', width: 560, height: 649 },
  symbol: { primary: '/brand/symbol.png', white: '/brand/symbol-white.png', width: 486, height: 422 },
} as const;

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
    phone: '+212627204690',
    phoneDisplay: '+212 627-204690',
    whatsapp: '212627204690',
    address: 'Gueliz, Marrakech 40000, Morocco',
  },
  social: {
    handle: '@aframedreamma',
    instagram: 'https://www.instagram.com/aframedreamma/',
    tiktok: 'https://www.tiktok.com/@aframedreamma',
    youtube: 'https://www.youtube.com/@aframedreamma',
    facebook: 'https://www.facebook.com/aframedreamma',
    linkedin: 'https://www.linkedin.com/company/aframedreamma',
  },
} as const;
