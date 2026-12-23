/**
 * Minimal fetch client for the Laravel API.
 * - Same-origin cookies (Sanctum SPA auth) with automatic CSRF cookie bootstrap.
 * - Normalized ApiError with Laravel validation errors.
 */
import type { Locale } from './locales';

export const API_BASE = '/api/v1';

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  /** True when the answer came from the Laravel API ({message}). Hosts have their own errors, sometimes also JSON: Vercel sends {error}. */
  fromApi: boolean;
  constructor(status: number, message: string, errors: Record<string, string[]> = {}, fromApi = false) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.fromApi = fromApi;
  }
  /** First validation message for a field. */
  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

/** Language of the API's messages when a call does not name one. The dashboard sets it; the website always passes its own. */
let defaultLocale: Locale | null = null;
export function setApiLocale(locale: Locale | null): void {
  defaultLocale = locale;
}

let csrfReady: Promise<void> | null = null;
function readCookie(name: string): string | null {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/[-.]/g, '\\$&') + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : null;
}
export async function ensureCsrf(force = false): Promise<void> {
  if (!force && readCookie('XSRF-TOKEN')) return;
  if (!csrfReady || force) {
    csrfReady = fetch('/sanctum/csrf-cookie', { credentials: 'include' }).then(() => undefined);
  }
  return csrfReady;
}

type Query = Record<string, string | number | boolean | null | undefined | Array<string | number>>;
export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  locale?: Locale;
  signal?: AbortSignal;
  raw?: boolean; // return the Response (for blobs)
}

export function buildQuery(query?: Query): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    if (Array.isArray(v)) v.forEach((item) => params.append(`${k}[]`, String(item)));
    else params.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export async function request<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const method = opts.method ?? 'GET';
  const isForm = typeof FormData !== 'undefined' && opts.body instanceof FormData;
  if (method !== 'GET') await ensureCsrf();

  const headers: Record<string, string> = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  const locale = opts.locale ?? defaultLocale;
  if (locale) headers['X-Locale'] = locale;
  if (!isForm && opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) headers['X-XSRF-TOKEN'] = xsrf;

  const url = (path.startsWith('http') || path.startsWith('/') ? path : `${API_BASE}/${path}`) + buildQuery(opts.query);
  const send = () =>
    fetch(url, {
      method,
      headers,
      credentials: 'include',
      signal: opts.signal,
      body: opts.body === undefined ? undefined : isForm ? (opts.body as FormData) : JSON.stringify(opts.body),
    });

  let res = await send();
  if (res.status === 419) {
    // CSRF token mismatch / expired session — refresh cookie once and retry
    await ensureCsrf(true);
    const fresh = readCookie('XSRF-TOKEN');
    if (fresh) headers['X-XSRF-TOKEN'] = fresh;
    res = await send();
  }

  if (opts.raw) {
    if (!res.ok) throw new ApiError(res.status, res.statusText);
    return res as unknown as T;
  }
  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON */
  }
  if (!res.ok) {
    throw new ApiError(res.status, json?.message ?? res.statusText ?? 'Request failed', json?.errors ?? {}, typeof json?.message === 'string');
  }
  return json as T;
}

export const api = {
  get: <T>(path: string, query?: Query, locale?: Locale) => request<T>(path, { query, locale }),
  post: <T>(path: string, body?: unknown, locale?: Locale) => request<T>(path, { method: 'POST', body, locale }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  /** Download a file (PDF/CSV) through the authenticated session. */
  async download(path: string, query?: Query, fallbackName = 'download') {
    const res = await request<Response>(path, { query, raw: true });
    const blob = await res.blob();
    const cd = res.headers.get('Content-Disposition') ?? '';
    const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd)?.[1] ?? fallbackName;
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = decodeURIComponent(name);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  },
};
