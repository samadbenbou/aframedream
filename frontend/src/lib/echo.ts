/**
 * Laravel Echo (Reverb) client factory. Lazily imported so the realtime bundle only loads when chat is used.
 * Config comes from /api/v1/site (realtime) with VITE_REVERB_* env vars as fallback.
 * Returns null when realtime is not configured — callers must fall back to polling.
 */
import type Echo from 'laravel-echo';

export interface RealtimeConfig { key?: string | null; host?: string | null; port?: number | string | null; scheme?: string | null }

let instance: Echo<'reverb'> | null = null;

export async function getEcho(cfg?: RealtimeConfig | null): Promise<Echo<'reverb'> | null> {
  if (instance) return instance;
  const key = cfg?.key || import.meta.env.VITE_REVERB_APP_KEY;
  if (!key) return null;
  const [{ default: EchoCtor }, { default: Pusher }] = await Promise.all([import('laravel-echo'), import('pusher-js')]);
  (window as unknown as { Pusher: unknown }).Pusher = Pusher;
  const scheme = cfg?.scheme || import.meta.env.VITE_REVERB_SCHEME || 'https';
  const port = Number(cfg?.port || import.meta.env.VITE_REVERB_PORT || (scheme === 'https' ? 443 : 80));
  instance = new EchoCtor({
    broadcaster: 'reverb',
    key,
    wsHost: cfg?.host || import.meta.env.VITE_REVERB_HOST || window.location.hostname,
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: '/broadcasting/auth',
    auth: { headers: { 'X-Requested-With': 'XMLHttpRequest' } },
    withCredentials: true,
  } as never);
  return instance;
}

export function disconnectEcho() {
  instance?.disconnect();
  instance = null;
}
