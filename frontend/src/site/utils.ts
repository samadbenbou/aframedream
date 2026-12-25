import type { PageData, Section, SectionContent } from '@/lib/types';

/** Section content helper with graceful fallbacks when the CMS has no entry yet. */
export function sectionOf(page: PageData | undefined, key: string): Section | undefined {
  return page?.sections?.[key];
}

/** False once the CMS has answered without this section (hidden or unpublished); true while loading or offline. */
export function isShown(page: PageData | undefined, key: string): boolean {
  return !page || !!page.sections?.[key];
}

export function text(content: SectionContent | undefined, field: keyof SectionContent | string, fallback = ''): string {
  const v = content?.[field as string];
  return typeof v === 'string' && v.trim() !== '' ? v : fallback;
}

/** Absolute or root-relative URL check for image fields. */
export function imageUrl(src: unknown): string | null {
  if (typeof src !== 'string' || !src) return null;
  if (/^(https?:)?\/\//.test(src) || src.startsWith('/') || src.startsWith('data:')) return src;
  return `/storage/${src.replace(/^\/+/, '')}`;
}

export function whatsappLink(number: string, message?: string) {
  const n = number.replace(/[^\d]/g, '');
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export function telLink(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function pad2(n: number) {
  return n.toString().padStart(2, '0');
}

/** Promo or referral code of the link that brought the visitor (?ref=), kept for the session. */
export function getCode(): string {
  try {
    const code = new URLSearchParams(window.location.search).get('ref')?.trim().slice(0, 40);
    if (code) sessionStorage.setItem('afd.code', code);
    return sessionStorage.getItem('afd.code') ?? '';
  } catch {
    return '';
  }
}

/** Read UTM parameters once from the landing URL (kept for the session) to attach to leads. */
export function getUtm(): Record<string, string> | undefined {
  try {
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
    const params = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    keys.forEach((k) => {
      const v = params.get(k);
      if (v) found[k] = v.slice(0, 120);
    });
    if (Object.keys(found).length) sessionStorage.setItem('afd.utm', JSON.stringify(found));
    const stored = sessionStorage.getItem('afd.utm');
    return stored ? JSON.parse(stored) : undefined;
  } catch {
    return undefined;
  }
}
