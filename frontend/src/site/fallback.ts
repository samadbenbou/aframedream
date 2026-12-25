import { BRAND } from '@/config/brand';
import { LOCALE_META, PAGE_SEGMENTS, type Locale } from '@/lib/locales';
import type { SiteData } from '@/lib/types';

/** Used while /site loads or if the API is unreachable, so the chrome (header/footer/contact links) always works. */
export function fallbackSite(locale: Locale): SiteData {
  return {
    locale,
    locales: ['fr', 'ar', 'en', 'es'],
    dir: LOCALE_META[locale].dir,
    company: { name: BRAND.name, tagline: null, description: null },
    contact: {
      email: BRAND.contact.email,
      phone: BRAND.contact.phone,
      phone_display: BRAND.contact.phoneDisplay,
      whatsapp: BRAND.contact.whatsapp,
      whatsapp_url: `https://wa.me/${BRAND.contact.whatsapp}`,
      address: BRAND.contact.address,
      map_url: 'https://maps.google.com/?q=Gueliz%2C%20Marrakech%2040000%2C%20Morocco',
      opening_hours: null,
      booking_url: 'https://calendly.com/myaframedream/a-frame-investing',
      booking_open: false,
    },
    social: { handle: BRAND.social.handle, instagram: BRAND.social.instagram, youtube: null, facebook: null, tiktok: BRAND.social.tiktok },
    navigation: { services: [] },
    forms: { budget_options: [], contact_budget_options: [], investment_interests: [], privacy_version: '2026-12-01' },
    seo: { default_title: 'A-FRAME DREAM', default_description: '', og_image: null },
    realtime: { enabled: false, key: null, host: null, port: null, scheme: null },
    routes: PAGE_SEGMENTS as unknown as SiteData['routes'],
  };
}
