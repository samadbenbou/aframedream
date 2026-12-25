import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { PushDevice, Wrapped } from '@/lib/types';

/** Notifications on this device, and installing the dashboard as an app. */

const WORKER = '/admin-sw.js';
const SCOPE = '/admin';
const KNOWN = 'afd.admin.device';
export const DEVICES_KEY = ['admin', 'push'] as const;
type PushInfo = Wrapped<{ public_key: string; devices: PushDevice[] }>;

export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i]);
const current = async () => (canPush() ? ((await navigator.serviceWorker.getRegistration(SCOPE))?.pushManager.getSubscription() ?? null) : null);

async function subscribe(): Promise<void> {
  const [{ data }, registration] = await Promise.all([api.get<PushInfo>('admin/push'), navigator.serviceWorker.register(WORKER, { scope: SCOPE })]);
  const key = bytes(data.public_key);
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && !same(subscription.options.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  if (!subscription) {
    await active(registration);
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }
  const { endpoint, keys } = subscription.toJSON();
  await api.post('admin/push', { endpoint, keys });
  localStorage.setItem(KNOWN, await hashOf(endpoint!));
}

function active(registration: ServiceWorkerRegistration): Promise<void> {
  if (registration.active) return Promise.resolve();
  const worker = registration.installing ?? registration.waiting;
  return new Promise((resolve) => worker?.addEventListener('statechange', () => worker.state === 'activated' && resolve()));
}

/** Before signing out: the next person on this device must not read these notifications. */
export async function forgetDevice(): Promise<void> {
  try {
    const subscription = await current();
    if (!subscription) return;
    await api.post('admin/push/forget', { endpoint: subscription.endpoint });
    await subscription.unsubscribe();
  } catch { /* signing out goes on */ }
}

type State = 'unknown' | 'unsupported' | 'install-first' | 'blocked' | 'off' | 'on';

export function useDeviceNotifications() {
  const qc = useQueryClient();
  const [state, setState] = useState<State>('unknown');
  const [endpoint, setEndpoint] = useState<string | null>(null);
  const look = useCallback(async () => {
    if (!canPush()) return setState(isApple() && !isInstalled() ? 'install-first' : 'unsupported');
    const subscription = await current().catch(() => null);
    setEndpoint(subscription?.endpoint ?? null);
    setState(Notification.permission === 'denied' ? 'blocked' : subscription && Notification.permission === 'granted' ? 'on' : 'off');
  }, []);
  useEffect(() => { void look(); }, [look]);
  const done = async () => { await look(); void qc.invalidateQueries({ queryKey: DEVICES_KEY }); window.dispatchEvent(new Event('afd:push')); };
  useEffect(() => { const f = () => void look(); window.addEventListener('afd:push', f); return () => window.removeEventListener('afd:push', f); }, [look]);
  return {
    state, endpoint,
    turnOn: async () => {
      if ((await Notification.requestPermission()) === 'granted') await subscribe();
      await done();
    },
    turnOff: async () => { await forgetDevice(); await done(); },
  };
}

/** Run once per opening: a browser may have changed the address of this device, or its owner may have removed it from another one. */
export async function refreshDevice(): Promise<void> {
  try {
    const subscription = await current();
    if (!subscription) return;
    const hash = await hashOf(subscription.endpoint);
    const { data } = await api.get<PushInfo>('admin/push');
    if (data.devices.some((d) => d.hash === hash) && same(subscription.options.applicationServerKey, bytes(data.public_key))) return;
    if (localStorage.getItem(KNOWN) === hash) await subscription.unsubscribe();
    else await subscribe();
  } catch { /* the bell still works */ }
}

export async function hashOf(text: string): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---- Install as an app ---- */
interface InstallEvent extends Event { prompt: () => Promise<{ outcome: string }> }
let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e as InstallEvent; tell(); });
window.addEventListener('appinstalled', () => { offer = null; tell(); });

/** A function that opens the browser's own install window, or null where the browser does not offer one. */
export function useInstall(): (() => Promise<void>) | null {
  const event = useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => offer);
  return event ? async () => { await event.prompt(); offer = null; tell(); } : null;
}

export function linkManifest(): void {
  if (document.querySelector('link[rel=manifest]')) return;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: '/admin.webmanifest' }));
}
