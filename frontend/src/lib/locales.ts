export const LOCALES = ['fr', 'ar', 'en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

export const LOCALE_META: Record<Locale, { label: string; short: string; dir: 'ltr' | 'rtl'; intl: string; ogLocale: string }> = {
  fr: { label: 'Français', short: 'FR', dir: 'ltr', intl: 'fr-MA', ogLocale: 'fr_MA' },
  ar: { label: 'العربية', short: 'AR', dir: 'rtl', intl: 'ar-MA', ogLocale: 'ar_MA' },
  en: { label: 'English', short: 'EN', dir: 'ltr', intl: 'en-GB', ogLocale: 'en_GB' },
  es: { label: 'Español', short: 'ES', dir: 'ltr', intl: 'es-ES', ogLocale: 'es_ES' },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** Localized first-level URL segments. Keep in sync with backend config/site.php ('routes'). */
export const PAGE_SEGMENTS = {
  home: { fr: '', ar: '', en: '', es: '' },
  about: { fr: 'a-propos', ar: 'about', en: 'about', es: 'sobre-nosotros' },
  services: { fr: 'services', ar: 'services', en: 'services', es: 'servicios' },
  projects: { fr: 'realisations', ar: 'projects', en: 'projects', es: 'proyectos' },
  investment: { fr: 'investissement', ar: 'investment', en: 'investment', es: 'inversion' },
  blog: { fr: 'blog', ar: 'blog', en: 'blog', es: 'blog' },
  contact: { fr: 'contact', ar: 'contact', en: 'contact', es: 'contacto' },
  quote: { fr: 'demande-de-devis', ar: 'request-a-quote', en: 'request-a-quote', es: 'solicitar-presupuesto' },
  privacy: { fr: 'politique-de-confidentialite', ar: 'privacy-policy', en: 'privacy-policy', es: 'politica-de-privacidad' },
  support: { fr: 'support', ar: 'support', en: 'support', es: 'support' },
  card: { fr: 'card', ar: 'card', en: 'card', es: 'card' },
  booking: { fr: 'rendez-vous', ar: 'booking', en: 'booking', es: 'reservar-cita' },
  signature: { fr: 'signature', ar: 'signature', en: 'signature', es: 'signature' },
  guide: { fr: 'guide-investissement', ar: 'investment-guide', en: 'investment-guide', es: 'guia-de-inversion' },
} as const satisfies Record<string, Record<Locale, string>>;

export type PageKey = keyof typeof PAGE_SEGMENTS;

/** Build a localized path, e.g. localePath('es', 'services', 'construccion-en-madera') → /es/servicios/construccion-en-madera */
export function localePath(locale: Locale, page: PageKey, slug?: string | null): string {
  const seg = PAGE_SEGMENTS[page][locale];
  const parts = [locale, seg, slug ?? ''].filter(Boolean);
  return '/' + parts.join('/');
}

/** Detect the visitor's preferred locale: stored preference → browser languages → default. */
export function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem('afd.locale');
    if (isLocale(stored)) return stored;
  } catch {
    /* storage unavailable */
  }
  const langs = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  for (const l of langs) {
    const code = l?.slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return DEFAULT_LOCALE;
}

export function persistLocale(locale: Locale) {
  try {
    localStorage.setItem('afd.locale', locale);
  } catch {
    /* ignore */
  }
}

/** Apply lang/dir on <html> so the whole document (scrollbars, form controls) mirrors correctly. */
export function applyDocumentLocale(locale: Locale) {
  const root = document.documentElement;
  root.lang = locale;
  root.dir = LOCALE_META[locale].dir;
}

export function formatNumber(value: number, locale: Locale, opts?: Intl.NumberFormatOptions) {
  // Latin digits for Arabic too (standard usage in Morocco); RTL handled by bidi isolation.
  const tag = locale === 'ar' ? 'ar-MA-u-nu-latn' : LOCALE_META[locale].intl;
  return new Intl.NumberFormat(tag, opts).format(value);
}

export function formatDate(value: string | Date | null | undefined, locale: Locale, opts?: Intl.DateTimeFormatOptions) {
  if (!value) return '';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  const tag = locale === 'ar' ? 'ar-MA-u-nu-latn' : LOCALE_META[locale].intl;
  return new Intl.DateTimeFormat(tag, opts ?? { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export function formatMoney(value: number | string, currency: string, locale: Locale) {
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return formatNumber(Number.isFinite(n) ? n : 0, locale, { style: 'currency', currency, minimumFractionDigits: 2 });
}
