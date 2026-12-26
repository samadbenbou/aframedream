import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BookingDays } from '@/lib/types';
import { formatDate, type Locale } from '@/lib/locales';
import { useSite } from '../context';

export const slotTime = (iso: string, locale: Locale, timeZone: string) => formatDate(iso, locale, { hour: '2-digit', minute: '2-digit', timeZone });
export const slotDay = (iso: string, locale: Locale, timeZone: string) => formatDate(iso, locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone });

/** The time zone of the visitor's device, when its clock differs from the company's at that moment. */
export function visitorZone(iso: string, companyZone: string): string | null {
  const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const at = (timeZone: string) => new Intl.DateTimeFormat('en', { dateStyle: 'short', timeStyle: 'short', timeZone }).format(new Date(iso));
  return mine && at(mine) !== at(companyZone) ? mine : null;
}

const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

/** The days of one month in weeks that start on Monday; null before the first day. */
function monthCells(month: string): Array<string | null> {
  const [y, m] = month.split('-').map(Number);
  const before = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array<null>(before).fill(null), ...Array.from({ length }, (_, i) => iso(y, m - 1, i + 1))];
}

/** A month with its free days, then the free times of the chosen day, always in the company's time zone. */
export function SlotPicker({ data, day, value, onDay, onChange, error }: {
  data: BookingDays; day: string | null; value: string | null; onDay: (day: string) => void; onChange: (iso: string) => void; error?: string;
}) {
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const days = Object.keys(data.days);
  const current = day && data.days[day] ? day : days[0];
  const months = useMemo(() => [...new Set(Object.keys(data.days).map((d) => d.slice(0, 7)))], [data.days]);
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked && months.includes(picked) ? picked : current.slice(0, 7);
  const at = months.indexOf(month);
  const part = (d: string, options: Intl.DateTimeFormatOptions) => formatDate(`${d}T12:00:00Z`, locale, { ...options, timeZone: 'UTC' });
  const elsewhere = visitorZone(data.days[current][0], data.timezone);
  const step = (to: number, label: string, Icon: typeof ChevronLeft) => (
    <button type="button" disabled={!months[to]} onClick={() => setPicked(months[to])} aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full text-mist transition-colors hover:bg-white/15 disabled:opacity-25">
      <Icon className="flip-rtl h-5 w-5" aria-hidden="true" />
    </button>
  );
  return (
    <div>
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,15rem)]">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="ps-2 text-[17px] font-medium first-letter:uppercase" aria-live="polite">{part(`${month}-01`, { month: 'long', year: 'numeric' })}</p>
            <div className="flex">{step(at - 1, t('booking.previousMonth'), ChevronLeft)}{step(at + 1, t('booking.nextMonth'), ChevronRight)}</div>
          </div>
          <div className="grid grid-cols-7 text-center text-[13px] text-mist-dim" aria-hidden="true">
            {/* 1 January 2024 was a Monday */}
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <span key={n} className="py-2">{part(`2024-01-0${n}`, { weekday: locale === 'ar' ? 'narrow' : 'short' })}</span>)}
          </div>
          <div role="radiogroup" aria-label={t('booking.day')} className="grid grid-cols-7 gap-y-1">
            {monthCells(month).map((d, i) => {
              if (!d) return <span key={`empty-${i}`} />;
              const n = part(d, { day: 'numeric' });
              if (!data.days[d]) return <span key={d} className="mx-auto flex h-11 w-full max-w-11 items-center justify-center text-base text-mist/35">{n}</span>;
              return (
                <button key={d} type="button" role="radio" aria-checked={d === current} aria-label={part(d, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => { setPicked(null); onDay(d); }}
                  className={clsx('mx-auto flex h-11 w-full max-w-11 items-center justify-center rounded-full text-base font-medium transition-colors', d === current ? 'bg-glow text-ink' : 'bg-white/14 text-mist hover:bg-white/28')}>{n}</button>
              );
            })}
          </div>
        </div>
        <div>
          <p className="mb-3 text-[17px] font-medium md:pt-2.5"><span className="inline-block first-letter:uppercase">{part(current, { weekday: 'long', day: 'numeric', month: 'long' })}</span></p>
          <div role="radiogroup" aria-label={t('booking.time')} className="grid grid-cols-3 gap-2.5 md:max-h-80 md:grid-cols-2 md:overflow-y-auto md:pe-1">
            {data.days[current].map((slot) => (
              <button key={slot} type="button" role="radio" aria-checked={slot === value} onClick={() => onChange(slot)} dir="ltr"
                className={clsx('min-h-11 rounded-full border text-base tabular-nums transition-colors', slot === value ? 'border-glow bg-glow font-medium text-ink' : 'border-white/25 text-mist hover:border-glow hover:bg-white/10')}>{slotTime(slot, locale, data.timezone)}</button>
            ))}
          </div>
        </div>
      </div>
      {elsewhere && <p className="mt-5 text-[15px] text-mist-dim">{t('booking.timezone')}</p>}
      {error && <p className="mt-3 text-[15px] font-medium text-[#ffb4a2]" role="alert">{error}</p>}
    </div>
  );
}
