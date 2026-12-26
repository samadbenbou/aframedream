import { useSyncExternalStore } from 'react';

/** `all` also allows the Calendly calendar, shown while our own agenda is closed: the only part of the site that sets cookies we do not need ourselves. */
export type CookieChoice = 'all' | 'necessary';

const KEY = 'afd.cookies';
const listeners = new Set<() => void>();
let choice: CookieChoice | null = read();
let asking = choice === null;

function read(): CookieChoice | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'all' || v === 'necessary' ? v : null;
  } catch { return null; }
}
const changed = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function chooseCookies(value: CookieChoice) {
  choice = value;
  asking = false;
  try { localStorage.setItem(KEY, value); } catch { /* the choice then lasts for this visit */ }
  changed();
}
/** Shows the banner again, so a visitor can change their mind. */
export function askCookies() { asking = true; changed(); }

export const useCookieChoice = () => useSyncExternalStore(subscribe, () => choice);
export const useAskingCookies = () => useSyncExternalStore(subscribe, () => asking);
