import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { applyDocumentLocale, DEFAULT_LOCALE, isLocale, type Locale } from '@/lib/locales';
import { setLanguage } from '@/lib/i18n';
import { setApiLocale } from '@/lib/api';

const KEY = 'afd.admin.locale';

interface Ctx { locale: Locale; setLocale: (l: Locale) => void; ready: boolean }
const LocaleCtx = createContext<Ctx>({ locale: DEFAULT_LOCALE, setLocale: () => undefined, ready: false });

function initial(): Locale {
  try {
    const v = localStorage.getItem(KEY);
    if (isLocale(v)) return v;
  } catch {
    /* ignore */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2) : null;
  return isLocale(nav) ? nav : DEFAULT_LOCALE;
}

export function AdminLocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initial);
  const [ready, setReady] = useState(false);

  // During render, so that the first requests of child components already use it.
  setApiLocale(locale);
  useEffect(() => {
    setApiLocale(locale);
    return () => setApiLocale(null);
  }, [locale]);

  useEffect(() => {
    let cancelled = false;
    applyDocumentLocale(locale);
    setLanguage('admin', locale).then(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
    setLocaleState(l);
  }, []);

  return <LocaleCtx.Provider value={{ locale, setLocale, ready }}>{children}</LocaleCtx.Provider>;
}

export const useAdminLocale = () => useContext(LocaleCtx);
