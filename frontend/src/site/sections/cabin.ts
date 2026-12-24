import type { TFunction } from 'i18next';
import { SIZES } from '../investment/tour/tour';

export const OPTIONS = ['pool', 'solar', 'garden', 'terrace'] as const;
export type CabinOption = (typeof OPTIONS)[number];

/** Query of the quote page for a chosen cabin; `cabinMessage` reads it back. */
export function cabinQuery(serviceId: number, size: number, options: CabinOption[]) {
  const params = new URLSearchParams({ service: String(serviceId), size: String(size) });
  if (options.length) params.set('options', options.join(','));
  return params.toString();
}

/** First lines of the quote request, so the team receives the chosen size and options. The visitor can edit them. */
export function cabinMessage(params: URLSearchParams, t: TFunction<'site'>): string | undefined {
  const size = Number(params.get('size'));
  if (!SIZES.includes(size)) return undefined;
  const wanted = params.get('options')?.split(',') ?? [];
  const options = OPTIONS.filter((o) => wanted.includes(o)).map((o) => t(`cabin.options.${o}`));
  return [t('cabin.message', { size, area: size * size }), options.length ? t('cabin.messageOptions', { options: options.join(', ') }) : null]
    .filter(Boolean).join('\n') + '\n';
}
