import { formatDate, formatMoney, formatNumber, type Locale } from '@/lib/locales';

/** "2026-03" → "Mar 26" in the admin language (Latin digits). */
export function monthLabel(month: string, locale: Locale): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return formatDate(new Date(y, m - 1, 1), locale, { month: 'short', year: '2-digit' });
}

export const money = (v: string | number | null | undefined, currency: string, locale: Locale) => formatMoney(v ?? 0, currency || 'MAD', locale);
export const num = (v: number | string | null | undefined, locale: Locale, opts?: Intl.NumberFormatOptions) => formatNumber(Number(v ?? 0), locale, opts);
export const date = (v: string | null | undefined, locale: Locale) => (v ? formatDate(v, locale, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
export const dateTime = (v: string | null | undefined, locale: Locale) => (v ? formatDate(v, locale, { dateStyle: 'medium', timeStyle: 'short' }) : '—');

export function compactMoney(v: number, currency: string, locale: Locale) {
  return formatNumber(v, locale, { notation: 'compact', maximumFractionDigits: 1 }) + ' ' + currency;
}

export function relativeTime(v: string | null | undefined, locale: Locale): string {
  if (!v) return '';
  const diff = (new Date(v).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : locale, { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return formatDate(v, locale, { day: 'numeric', month: 'short', year: 'numeric' });
}
