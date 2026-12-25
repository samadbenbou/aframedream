import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import type { BookingDays } from '@/lib/types';
import { formatDate, type Locale } from '@/lib/locales';
import { useSite } from '../context';

export const slotTime = (iso: string, locale: Locale, timeZone: string) => formatDate(iso, locale, { hour: '2-digit', minute: '2-digit', timeZone });
export const slotDay = (iso: string, locale: Locale, timeZone: string) => formatDate(iso, locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone });

/** Free days, then the free times of the chosen day, always in the company's time zone. */
export function SlotPicker({ data, day, value, onDay, onChange, error }: {
  data: BookingDays; day: string | null; value: string | null; onDay: (day: string) => void; onChange: (iso: string) => void; error?: string;
}) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const days = Object.keys(data.days);
  const current = day && data.days[day] ? day : days[0];
  const elsewhere = useMemo(() => {
    const now = new Date();
    const at = (timeZone?: string) => new Intl.DateTimeFormat('en', { hour: 'numeric', minute: 'numeric', timeZone }).format(now);
    return at() !== at(data.timezone);
  }, [data.timezone]);
  const part = (d: string, options: Intl.DateTimeFormatOptions) => formatDate(`${d}T12:00:00Z`, locale, { ...options, timeZone: 'UTC' });
  return (
    <div>
      <div role="radiogroup" aria-label={t('booking.day')} className="-mx-1 flex snap-x gap-2.5 overflow-x-auto px-1 pb-3">
        {days.map((d) => (
          <button key={d} type="button" role="radio" aria-checked={d === current} aria-label={part(d, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => onDay(d)}
            className={clsx('flex min-w-[4.75rem] shrink-0 snap-start flex-col items-center rounded-2xl border px-3 py-3 transition-colors', d === current ? 'border-glow bg-glow text-ink' : 'border-white/20 text-mist hover:border-white/50')}>
            <span className="text-[13px]">{part(d, { weekday: 'short' })}</span><span className="text-[22px] font-medium leading-tight">{part(d, { day: 'numeric' })}</span><span className="text-[13px]">{part(d, { month: 'short' })}</span>
          </button>
        ))}
      </div>
      <div role="radiogroup" aria-label={t('booking.time')} className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
        {data.days[current]?.map((iso) => (
          <button key={iso} type="button" role="radio" aria-checked={iso === value} onClick={() => onChange(iso)} dir="ltr"
            className={clsx('min-h-11 rounded-full border text-base tabular-nums transition-colors', iso === value ? 'border-glow bg-glow font-medium text-ink' : 'border-white/20 text-mist hover:border-white/50')}>{slotTime(iso, locale, data.timezone)}</button>
        ))}
      </div>
      {elsewhere && <p className="mt-4 text-[15px] text-mist-dim">{t('booking.timezone')}</p>}
      {error && <p className="mt-3 text-[15px] font-medium text-[#ffb4a2]" role="alert">{error}</p>}
    </div>
  );
}
