import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { formatDate } from '@/lib/locales';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { Card } from '../../components/ui';
import { entryStyle } from './entryStyle';
import { onDay, timeOf, toDate, type Entry } from './dates';

const HOUR = 46; // pixels
const MIN_BLOCK = 24;

interface Block { entry: Entry; top: number; height: number; column: number; columns: number }

/** Place the timed entries of a day; entries that overlap share the width. */
function layout(entries: Entry[], day: string): Block[] {
  const midnight = toDate(day).getTime();
  const px = (d: Date) => Math.min(24 * HOUR, Math.max(0, ((d.getTime() - midnight) / 3_600_000) * HOUR));
  const blocks = entries.map((entry): Block => {
    const top = Math.min(px(entry.start!), 24 * HOUR - MIN_BLOCK);
    return { entry, top, height: Math.max(MIN_BLOCK, px(entry.end!) - top), column: 0, columns: 1 };
  }).sort((a, b) => a.top - b.top || b.height - a.height);
  let group: Block[] = [];
  let ends: number[] = [];
  const finish = () => { group.forEach((b) => { b.columns = ends.length; }); group = []; ends = []; };
  for (const b of blocks) {
    if (ends.length && ends.every((end) => end <= b.top)) finish();
    const free = ends.findIndex((end) => end <= b.top);
    b.column = free === -1 ? ends.length : free;
    ends[b.column] = b.top + b.height;
    group.push(b);
  }
  finish();
  return blocks;
}

export function WeekView({ days, today, entries, onCreate, onOpen }: { days: string[]; today: string; entries: Entry[]; onCreate: (day: string, time?: string) => void; onOpen: (e: Entry) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const scroller = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 6.5 * HOUR;
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  const grid = 'grid grid-cols-[52px_repeat(7,minmax(0,1fr))]';
  // Events of several days are drawn at the top, like all-day events.
  const timed = (e: Entry) => !!e.start && e.first === e.last;

  return (
    <Card padded={false} className="overflow-hidden">
      <div ref={scroller} className="max-h-[70vh] overflow-auto">
        <div className="min-w-[760px]">
          <div className={clsx(grid, 'sticky top-0 z-20 border-b border-line bg-white dark:border-night-3 dark:bg-night-2')}>
            <span />
            {days.map((d) => (
              <div key={d} className="min-w-0 border-s border-line px-1 py-1.5 dark:border-night-3">
                <button type="button" onClick={() => onCreate(d)} aria-label={`${t('planning.new_event')}: ${formatDate(toDate(d), locale)}`} className="mb-1 flex w-full items-center justify-center gap-1.5 rounded py-0.5 text-[12px] text-taupe hover:bg-ivory dark:text-ivory/60 dark:hover:bg-night-3">
                  {formatDate(toDate(d), locale, { weekday: 'short' })}
                  <span className={clsx('flex h-6 min-w-6 items-center justify-center rounded-full text-[13px] font-semibold', d === today ? 'bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'text-charcoal dark:text-ivory')}>{Number(d.slice(8))}</span>
                </button>
                <div className="max-h-28 space-y-1 overflow-y-auto">
                  {onDay(entries, d).filter((e) => !timed(e)).map((e) => (
                    <button key={e.key} type="button" onClick={() => onOpen(e)} title={`${label('event_type', e.type)} · ${e.title}`} dir="auto" className={clsx('block w-full truncate rounded px-1.5 py-[3px] text-start text-[11.5px] leading-4', entryStyle(e), e.done && 'line-through opacity-60')}>{e.title}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className={grid}>
            <div className="relative" style={{ height: 24 * HOUR }}>
              {Array.from({ length: 23 }, (_, i) => <span key={i} dir="ltr" className="absolute end-2 text-[11px] tabular-nums text-taupe-light" style={{ top: (i + 1) * HOUR - 8 }}>{String(i + 1).padStart(2, '0')}:00</span>)}
            </div>
            {days.map((d) => (
              <div key={d} className={clsx('relative border-s border-line dark:border-night-3', d === today && 'bg-sand-light/25 dark:bg-night-3/25')} style={{ height: 24 * HOUR }}>
                {Array.from({ length: 24 }, (_, h) => {
                  const time = `${String(h).padStart(2, '0')}:00`;
                  return <button key={h} type="button" tabIndex={-1} onClick={() => onCreate(d, time)} aria-label={`${t('planning.new_event')}: ${formatDate(toDate(d), locale)}, ${time}`} className="block w-full border-b border-line/60 hover:bg-sand-light/50 dark:border-night-3/60 dark:hover:bg-night-3/50" style={{ height: HOUR }} />;
                })}
                {layout(onDay(entries, d).filter(timed), d).map(({ entry: e, top, height, column, columns }) => (
                  <button key={e.key} type="button" onClick={() => onOpen(e)} title={`${label('event_type', e.type)} · ${e.title}`}
                    className={clsx('absolute z-10 overflow-hidden rounded border border-white/70 px-1.5 py-0.5 text-start text-[11.5px] leading-4 dark:border-night-2', entryStyle(e))}
                    style={{ top, height, insetInlineStart: `${(column / columns) * 100}%`, width: `calc(${100 / columns}% - 2px)` }}>
                    <span className="block truncate font-medium" dir="auto">{e.title}</span>
                    {height > 36 && <span className="block truncate opacity-80"><bdi dir="ltr">{timeOf(e.start!)}</bdi>{e.event?.location ? ` · ${e.event.location}` : ''}</span>}
                  </button>
                ))}
                {d === today && <span className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-[#9b3d33]" style={{ top: ((now.getHours() * 60 + now.getMinutes()) / 60) * HOUR }} />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
