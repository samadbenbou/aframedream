import { getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/min';

/** A phone number as the form shows it: the chosen country, and the rest of the number. No country: the number is kept as typed. */
export interface PhoneParts { country: string; national: string }

/** Time zones of the places most visitors write from, to propose their code first. They can always change it. */
const ZONES: Record<string, string> = {
  'Africa/Casablanca': 'MA', 'Africa/El_Aaiun': 'MA', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Bahrain': 'BH', 'Asia/Muscat': 'OM',
  'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Atlantic/Canary': 'ES', 'Europe/Brussels': 'BE', 'Europe/Zurich': 'CH', 'Europe/London': 'GB', 'Europe/Berlin': 'DE', 'Europe/Amsterdam': 'NL', 'Europe/Rome': 'IT',
};

/** Places listed under the country whose code they share, since a number does not tell them apart. */
const SHARED: Record<string, string> = { EH: 'MA', GG: 'GB', JE: 'GB', IM: 'GB', AX: 'FI', SJ: 'NO', VA: 'IT', CC: 'AU', CX: 'AU' };

/** The country under which the code of `code` is offered; empty when there is none. */
export function phoneCountry(code?: string | null): string {
  if (!code) return '';
  return SHARED[code] ?? (isSupportedCountry(code) ? code : '');
}

export function guessCountry(): string {
  try {
    return ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? 'MA';
  } catch {
    return 'MA';
  }
}

export function dialCode(country: string): string {
  return phoneCountry(country) ? `+${getCountryCallingCode(country as CountryCode)}` : '';
}

/** Keeps what a phone number can hold, and turns the digits of Arabic keyboards into 0-9. */
export function cleanPhone(value: string): string {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[^0-9+()\-. ]/g, '');
}

/** Splits a complete number that carries its country code ("+971…" or "00971…"); null when it does not, or not yet. */
export function splitInternational(value: string): PhoneParts | null {
  const v = cleanPhone(value).trim().replace(/^00/, '+');
  const phone = v.startsWith('+') ? parsePhoneNumberFromString(v) : undefined;
  const country = phoneCountry(phone?.country ?? phone?.getPossibleCountries()[0]);
  if (!phone?.isPossible() || !country) return null;
  return { country, national: phone.formatInternational().slice(phone.countryCallingCode.length + 1).trim() };
}

/** The number to store, always with its country code once a country is chosen: MA and "0612345678" give "+212 612-345678". */
export function joinPhone({ country, national }: PhoneParts): string {
  const typed = national.trim();
  if (!/\d/.test(typed)) return '';
  if (/^(\+|00)/.test(typed)) return typed.replace(/^00/, '+');
  if (!country) return typed;
  return parsePhoneNumberFromString(typed, country as CountryCode)?.formatInternational() ?? `${dialCode(country)} ${typed}`;
}

/** Has a country code and a length that exists in that country. */
export function isPhone(value: string): boolean {
  return parsePhoneNumberFromString(value)?.isPossible() ?? false;
}
