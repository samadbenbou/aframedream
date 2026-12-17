/**
 * Admin realtime client (Laravel Reverb via Echo). Private channels are authorized through
 * /broadcasting/auth using the Sanctum session + XSRF header (request() from src/lib/api.ts).
 * Returns null when realtime is not configured; callers keep their polling fallback.
 */
import type Echo from 'laravel-echo';
import { api, request } from '@/lib/api';
import type { SiteData, Wrapped } from '@/lib/types';

let instance: Promise<Echo<'reverb'> | null> | null = null;

async function resolveConfig() {
  try {
    const site = await api.get<Wrapped<SiteData>>('site');
    if (site.data?.realtime?.enabled && site.data.realtime.key) return site.data.realtime;
  } catch {
    /* fall back to env */
  }
  const key = import.meta.env.VITE_REVERB_APP_KEY as string | undefined;
  return key
    ? { key, host: import.meta.env.VITE_REVERB_HOST as string, port: Number(import.meta.env.VITE_REVERB_PORT || 443), scheme: (import.meta.env.VITE_REVERB_SCHEME as string) || 'https' }
    : null;
}

export function getAdminEcho(): Promise<Echo<'reverb'> | null> {
  if (instance) return instance;
  instance = (async () => {
    const cfg = await resolveConfig();
    if (!cfg?.key) return null;
    const [{ default: EchoCtor }, { default: Pusher }] = await Promise.all([import('laravel-echo'), import('pusher-js')]);
    (window as unknown as { Pusher: unknown }).Pusher = Pusher;
    const scheme = cfg.scheme || 'https';
    const port = Number(cfg.port || (scheme === 'https' ? 443 : 80));
    try {
      return new EchoCtor({
        broadcaster: 'reverb',
        key: cfg.key,
        wsHost: cfg.host || window.location.hostname,
        wsPort: port,
        wssPort: port,
        forceTLS: scheme === 'https',
        enabledTransports: ['ws', 'wss'],
        authorizer: (channel: { name: string }) => ({
          authorize: (socketId: string, callback: (error: Error | null, data: unknown) => void) => {
            request('/broadcasting/auth', { method: 'POST', body: { socket_id: socketId, channel_name: channel.name } })
              .then((data) => callback(null, data))
              .catch((err) => callback(err as Error, null));
          },
        }),
      } as never);
    } catch {
      return null;
    }
  })();
  return instance;
}

export async function disconnectAdminEcho() {
  const e = await instance;
  e?.disconnect();
  instance = null;
}
