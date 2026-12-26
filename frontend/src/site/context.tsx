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
  openMeeting: () => void;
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

/** English slug of the A-frame service, the same in every language of the API answer. */
const CABIN_SERVICE = 'a-frame-houses-cabins';
/** Used for a click that comes before the list of services has loaded. */
const CABIN_SLUGS: Record<Locale, string> = {
  fr: 'maisons-et-cabanes-a-frame', ar: CABIN_SERVICE, en: CABIN_SERVICE, es: 'casas-y-cabanas-a-frame',
};
export const isCabinService = (s: { alternates: Alternates }) => s.alternates.en === CABIN_SERVICE;

/** Page where a visitor chooses a cabin for their own land. */
export function useCabinPath() {
  const { locale, site } = useSite();
  const path = usePath();
  return path('services', site.navigation.services.find(isCabinService)?.slug ?? CABIN_SLUGS[locale]);
}
