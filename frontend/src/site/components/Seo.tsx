import { useEffect } from 'react';
import { LOCALE_META, LOCALES, type Locale } from '@/lib/locales';
import { useSite } from '../context';
import { useAlternatePaths } from '../hooks';

interface SeoProps {
  title?: string | null;
  description?: string | null;
  image?: string | null;
  type?: 'website' | 'article';
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
  noindex?: boolean;
}

const SITE_URL = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, '') || '';

function upsertMeta(attr: 'name' | 'property', key: string, content: string | null | undefined) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Per-page SEO tags managed imperatively (updates the server-rendered tags injected by Laravel instead of duplicating them):
 * title, description, canonical, hreflang alternates (+ x-default), Open Graph / Twitter, JSON-LD.
 */
export function Seo({ title, description, image, type = 'website', jsonLd, noindex }: SeoProps) {
  const { locale, site } = useSite();
  const alternates = useAlternatePaths();

  const brand = site.company.name || 'A-FRAME DREAM';
  const fullTitle = title ? (title.toLowerCase().includes(brand.toLowerCase()) ? title : `${title} — ${brand}`) : site.seo.default_title || brand;
  const desc = description || site.seo.default_description || '';
  const img = image || site.seo.og_image || null;
  const ld = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const origin = SITE_URL || window.location.origin;
    document.title = fullTitle;
    upsertMeta('name', 'description', desc);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : null);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', desc);
    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:url', origin + window.location.pathname);
    upsertMeta('property', 'og:site_name', 'A-FRAME DREAM');
    upsertMeta('property', 'og:locale', LOCALE_META[locale].ogLocale);
    upsertMeta('property', 'og:image', img ? (img.startsWith('http') ? img : origin + img) : null);
    upsertMeta('name', 'twitter:card', img ? 'summary_large_image' : 'summary');

    document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]').forEach((n) => n.remove());
    const canonical = document.createElement('link');
    canonical.rel = 'canonical';
    canonical.href = origin + window.location.pathname;
    document.head.appendChild(canonical);
    (LOCALES as readonly Locale[]).forEach((l) => {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = l;
      link.href = origin + alternates[l];
      document.head.appendChild(link);
    });
    const xd = document.createElement('link');
    xd.rel = 'alternate';
    xd.hreflang = 'x-default';
    xd.href = origin + alternates.fr;
    document.head.appendChild(xd);

    document.head.querySelectorAll('script[data-seo-jsonld]').forEach((n) => n.remove());
    if (ld) {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.dataset.seoJsonld = '1';
      s.textContent = ld;
      document.head.appendChild(s);
    }
  }, [fullTitle, desc, img, type, ld, noindex, locale, alternates]);

  return null;
}
