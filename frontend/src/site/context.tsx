import { createContext, useContext, type ReactNode } from 'react';
import type { Locale, PageKey } from '@/lib/locales';
import { localePath } from '@/lib/locales';
import type { Alternates, SiteData } from '@/lib/types';

export interface SiteContextValue {
  locale: Locale;
  site: SiteData;
  siteReady: boolean;
  /** Localized slugs of the current detail page (service/project/post) for the language switcher + hreflang. */
  alternates: Alternates | null;
  setAlternates: (a: Alternates | null) => void;
  openGuide: () => void;
  openChat: () => void;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ value, children }: { value: SiteContextValue; children: ReactNode }) {
  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite(): SiteContextValue {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside <SiteProvider>');
  return ctx;
}

/** Localized path builder bound to the current locale. */
export function usePath() {
  const { locale } = useSite();
  return (page: PageKey, slug?: string | null) => localePath(locale, page, slug);
}
