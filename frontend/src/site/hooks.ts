import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { LOCALES, PAGE_SEGMENTS, type Locale, type PageKey, localePath } from '@/lib/locales';
import type { Alternates } from '@/lib/types';
import { useSite } from './context';

/** Identify the current page key + detail slug from the URL (e.g. /es/servicios/x → services, x). */
export function useCurrentPage(): { page: PageKey | null; slug: string | null } {
  const { locale } = useSite();
  const { pathname } = useLocation();
  return useMemo(() => {
    const parts = pathname.split('/').filter(Boolean).slice(1); // drop locale
    if (parts.length === 0) return { page: 'home', slug: null };
    const seg = decodeURIComponent(parts[0]);
    const page = (Object.keys(PAGE_SEGMENTS) as PageKey[]).find((k) => k !== 'home' && PAGE_SEGMENTS[k][locale] === seg) ?? null;
    return { page, slug: parts[1] ? decodeURIComponent(parts[1]) : null };
  }, [pathname, locale]);
}

/** Equivalent URL of the current page in every locale (uses registered detail-page alternates). */
export function useAlternatePaths(): Record<Locale, string> {
  const { alternates } = useSite();
  const { page, slug } = useCurrentPage();
  return useMemo(() => {
    const out = {} as Record<Locale, string>;
    (LOCALES as readonly Locale[]).forEach((l) => {
      if (!page) out[l] = `/${l}`;
      else if (slug) out[l] = alternates?.[l] ? localePath(l, page, alternates[l]) : localePath(l, page);
      else out[l] = localePath(l, page);
    });
    return out;
  }, [page, slug, alternates]);
}

/** Detail pages register their localized slugs so the language switcher + hreflang point to the right URL. */
export function useRegisterAlternates(alternates: Alternates | null | undefined) {
  const { setAlternates } = useSite();
  const key = alternates ? JSON.stringify(alternates) : '';
  useEffect(() => {
    setAlternates(alternates ?? null);
    return () => setAlternates(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, setAlternates]);
}

/** Reactive media query (SSR-safe default false). */
export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}
