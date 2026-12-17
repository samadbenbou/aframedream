/**
 * UI string translations (i18next). Two namespaces:
 *  - "site"  → src/i18n/site/{locale}.json  (public website chrome, forms, labels)
 *  - "admin" → src/i18n/admin/{locale}.json (dashboard)
 * Bundles are code-split and loaded on demand. Editable *content* comes from the CMS API, not from these files.
 */
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, type Locale } from './locales';

type Ns = 'site' | 'admin';
const loaders = import.meta.glob<{ default: Record<string, unknown> }>('../i18n/*/*.json');

i18n.use(initReactI18next).init({
  lng: DEFAULT_LOCALE,
  fallbackLng: ['fr', 'en'],
  ns: ['site', 'admin'],
  defaultNS: 'site',
  resources: {},
  partialBundledLanguages: true,
  interpolation: { escapeValue: false },
  returnNull: false,
  react: { useSuspense: false },
});

const loaded = new Set<string>();

export async function loadNamespace(ns: Ns, locale: Locale): Promise<void> {
  const wanted = Array.from(new Set([locale, 'fr', 'en'])) as Locale[];
  await Promise.all(
    wanted.map(async (l) => {
      const key = `${ns}:${l}`;
      if (loaded.has(key)) return;
      const loader = loaders[`../i18n/${ns}/${l}.json`];
      if (!loader) return;
      const mod = await loader();
      i18n.addResourceBundle(l, ns, mod.default, true, true);
      loaded.add(key);
    }),
  );
}

export async function setLanguage(ns: Ns, locale: Locale) {
  await loadNamespace(ns, locale);
  if (i18n.language !== locale) await i18n.changeLanguage(locale);
}

export default i18n;
