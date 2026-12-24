import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, ListChecks, Lock, MapPin, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate, type Locale } from '@/lib/locales';
import type { CalendarData, CalendarEvent, Task, Wrapped } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useUrlFilters } from '../../core/utils';
import { Button, Card, Checkbox, ErrorState, PageHeader, Spinner, useToast } from '../../components/ui';
import { EventDrawer } from './EventDrawer';
import { TaskDrawer } from './TaskDrawer';
import { WeekView } from './WeekView';
import { entryStyle } from './entryStyle';
import { addDays, addMonths, dayOf, isDay, monthDays, onDay, range, timeOf, toDate, toEntries, weekStart, type Entry } from './dates';

const VIEWS = ['month', 'week', 'list'] as const;
type View = (typeof VIEWS)[number];
const LIST_DAYS = 30;
const long = (day: string, locale: Locale) => formatDate(toDate(day), locale, { weekday: 'long', day: 'numeric', month: 'long' });

export function EntryLine({ entry, onOpen }: { entry: Entry; onOpen: (e: Entry) => void }) {
  const { t } = useT();
  const label = useEnumLabel();
  const e = entry.event;
  return (
    <button type="button" onClick={() => onOpen(entry)} className="flex w-full items-start gap-3 rounded-md px-2 py-2.5 text-start hover:bg-ivory dark:hover:bg-night-3/50">
      <span className={clsx('mt-1 h-3 w-3 shrink-0 rounded-full', entryStyle(entry))} />
      <span className="w-[88px] shrink-0 text-[12.5px] tabular-nums text-taupe dark:text-ivory/60">
        {entry.start && entry.first === entry.last ? <bdi dir="ltr">{timeOf(entry.start)}{e ? ` – ${timeOf(entry.end!)}` : ''}</bdi> : entry.kind === 'event' && t('planning.all_day')}
      </span>
      <span className="min-w-0 flex-1">
        <span className={clsx('block break-words text-[13.5px] font-medium', entry.done && 'text-taupe line-through')} dir="auto">{entry.title}</span>
        <span className="flex flex-wrap items-center gap-x-2 text-[12px] text-taupe dark:text-ivory/55">
          {label('event_type', entry.type)}
          {e?.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" aria-hidden />{e.location}</span>}
          {entry.task?.assigned_to && <span>{entry.task.assigned_to.name}</span>}
          {e?.is_private && <Lock className="h-3 w-3" aria-label={t('planning.private')} />}
        </span>
      </span>
    </button>
  );
}

function Chip({ entry, day, onOpen }: { entry: Entry; day: string; onOpen: (e: Entry) => void }) {
  const label = useEnumLabel();
  return (
    <button type="button" onClick={() => onOpen(entry)} title={`${label('event_type', entry.type)} · ${entry.title}`}
      className={clsx('relative z-10 flex w-full items-center gap-1 rounded px-1.5 py-[3px] text-start text-[11.5px] leading-4 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-taupe', entryStyle(entry), entry.done && 'line-through opacity-60')}>
      {entry.kind === 'task' && <ListChecks className="h-3 w-3 shrink-0" aria-hidden />}
      {entry.start && entry.first === day && <span className="shrink-0 tabular-nums opacity-80">{timeOf(entry.start)}</span>}
      <span className="truncate" dir="auto">{entry.title}</span>
    </button>
  );
}

function MonthView({ days, month, today, selected, entries, locale, onSelect, onCreate, onOpen, onMore }: {
  days: string[]; month: string; today: string; selected: string; entries: Entry[]; locale: Locale;
  onSelect: (day: string) => void; onCreate: (day: string) => void; onOpen: (e: Entry) => void; onMore: (day: string) => void;
}) {
  const { t } = useT();
  return (
    <>
      <Card padded={false} className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line bg-ivory/60 text-center text-[11px] font-semibold text-taupe dark:border-night-3 dark:bg-night/40 dark:text-ivory/55">
          {days.slice(0, 7).map((d) => <span key={d} className="truncate px-1 py-2">{formatDate(toDate(d), locale, { weekday: 'short' })}</span>)}
        </div>
        <div className="-mb-px -me-px grid grid-cols-7">
          {days.map((day) => {
            const list = onDay(entries, day);
            const shown = list.length > 4 ? list.slice(0, 3) : list;
            const name = long(day, locale);
            return (
              <div key={day} className={clsx('relative min-h-[58px] min-w-0 border-b border-e border-line p-1 sm:min-h-[122px] sm:p-1.5 dark:border-night-3', day.slice(0, 7) !== month && 'bg-ivory/50 dark:bg-night/40', day === selected && 'max-sm:bg-sand-light/70 max-sm:dark:bg-night-3')}>
                <button type="button" aria-label={`${name} (${list.length})`} aria-pressed={day === selected} onClick={() => onSelect(day)} className="absolute inset-0 sm:hidden" />
                <button type="button" aria-label={`${t('planning.new_event')}: ${name}`} onClick={() => onCreate(day)} className="absolute inset-0 hidden hover:bg-sand-light/30 sm:block dark:hover:bg-night-3/30" />
                <span className={clsx('pointer-events-none relative mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums sm:mx-0 sm:mb-1',
                  day === today ? 'bg-taupe font-semibold text-ivory dark:bg-sage dark:text-charcoal' : day.slice(0, 7) !== month ? 'text-taupe-light dark:text-ivory/35' : 'text-charcoal dark:text-ivory/85')}>{Number(day.slice(8))}</span>
                <div className="hidden space-y-1 sm:block">
                  {shown.map((e) => <Chip key={e.key} entry={e} day={day} onOpen={onOpen} />)}
                  {list.length > shown.length && <button type="button" onClick={() => onMore(day)} className="relative z-10 px-1.5 text-[11.5px] font-medium text-taupe hover:underline dark:text-ivory/60">{t('planning.more', { n: list.length - shown.length })}</button>}
                </div>
                <div className="pointer-events-none relative mt-1 flex flex-wrap justify-center gap-0.5 sm:hidden">{list.slice(0, 4).map((e) => <span key={e.key} className={clsx('h-1.5 w-1.5 rounded-full', entryStyle(e))} />)}</div>
              </div>
            );
          })}
        </div>
      </Card>
      <Card className="mt-4 sm:hidden">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold first-letter:uppercase">{long(selected, locale)}</h2>
          <Button size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onCreate(selected)}>{t('common.add')}</Button>
        </div>
        {onDay(entries, selected).length ? onDay(entries, selected).map((e) => <EntryLine key={e.key} entry={e} onOpen={onOpen} />) : <p className="py-4 text-[13px] text-taupe dark:text-ivory/55">{t('planning.nothing')}</p>}
      </Card>
    </>
  );
}

export default function Calendar() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const navigate = useNavigate();
  const toast = useToast();
  const today = dayOf(new Date());
  const { values: f, set, params } = useUrlFilters(['view', 'date', 'mine', 'hide', 'open', 'new'] as const);
  const view: View = VIEWS.includes(f.view as View) ? (f.view as View) : 'month';
  const cursor = isDay(f.date) ? f.date : today;
  const hidden = f.hide.split(',').filter(Boolean);
  const [start, setStart] = useState<{ day: string; time?: string }>();
  const [event, setEvent] = useState<CalendarEvent | null>(null);
  const [task, setTask] = useState<Task | null>(null);

  const days = useMemo(() => (view === 'month' ? monthDays(cursor) : view === 'week' ? range(weekStart(cursor), 7) : range(cursor, LIST_DAYS)), [view, cursor]);
  const from = days[0];
  const to = days[days.length - 1];
  const q = useQuery({
    queryKey: ['admin', 'planning', 'calendar', from, to, f.mine],
    queryFn: () => api.get<Wrapped<CalendarData>>('admin/calendar', { from, to, mine: f.mine === '1' }).then((r) => r.data),
    placeholderData: keepPreviousData,
    refetchInterval: 120_000,
  });
  const entries = useMemo(() => toEntries(q.data).filter((e) => !hidden.includes(e.kind === 'event' || e.kind === 'task' ? e.kind : 'date')), [q.data, f.hide]); // eslint-disable-line react-hooks/exhaustive-deps

  const opened = useQuery({
    queryKey: ['admin', 'planning-item', 'event', f.open], enabled: !!f.open && String(event?.id) !== f.open, retry: false, staleTime: Infinity, gcTime: 0,
    queryFn: () => api.get<Wrapped<CalendarEvent>>(`admin/calendar-events/${f.open}`).then((r) => r.data).catch((e) => { toast((e as Error).message, 'error'); throw e; }),
  });
  // Forgotten only once the address no longer names it, or a deleted event would be asked for again.
  useEffect(() => { if (!f.open) setEvent(null); }, [f.open]);
  const drawer = f.new ? 'new' : f.open ? (String(event?.id) === f.open ? event : opened.data ?? null) : null;

  const open = (e: Entry) => {
    if (e.event) { setEvent(e.event); set({ open: String(e.event.id) }, false); }
    else if (e.task) setTask(e.task);
    else if (e.url) navigate(e.url);
  };
  const create = (day?: string, time?: string) => { setStart({ day: day ?? (from <= today && today <= to ? today : cursor), time }); set({ new: '1' }, false); };
  const close = () => { setStart(undefined); set({ open: null, new: null, ...(params.has('client_id') || params.has('lead_id') ? ({ client_id: null, lead_id: null } as object) : {}) }, false); };
  const step = (n: 1 | -1) => set({ date: view === 'month' ? addMonths(cursor, n) : addDays(cursor, n * (view === 'week' ? 7 : LIST_DAYS)) }, false);
  const toggle = (kind: string, show: boolean) => set({ hide: (show ? hidden.filter((h) => h !== kind) : [...hidden, kind]).join(',') || null }, false);

  const short = { day: 'numeric', month: 'short' } as const;
  const title = view === 'month' ? formatDate(toDate(cursor), locale, { month: 'long', year: 'numeric' }) : `${formatDate(toDate(from), locale, short)} – ${formatDate(toDate(to), locale, { ...short, year: 'numeric' })}`;
  const busyDays = view === 'list' ? days.filter((d) => onDay(entries, d).length) : [];

  return (
    <div>
      <PageHeader title={t('nav.calendar')} subtitle={t('planning.calendar_sub')}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => create()}>{t('planning.new_event')}</Button>} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Button size="icon" onClick={() => step(-1)} aria-label={t('common.previous')}><ChevronLeft className="flip-rtl h-4 w-4" /></Button>
          <Button size="icon" onClick={() => step(1)} aria-label={t('common.next')}><ChevronRight className="flip-rtl h-4 w-4" /></Button>
          <Button className="h-9" onClick={() => set({ date: null }, false)}>{t('planning.today')}</Button>
          <h2 className="ms-2 text-[15px] font-semibold first-letter:uppercase" aria-live="polite">{title}</h2>
          {q.isFetching && <Spinner className="ms-1 h-4 w-4" />}
        </div>
        <div role="group" aria-label={t('planning.view')} className="inline-flex rounded-md border border-line bg-white p-0.5 dark:border-night-3 dark:bg-night-2">
          {VIEWS.map((v) => (
            <button key={v} type="button" aria-pressed={v === view} onClick={() => set({ view: v === 'month' ? null : v }, false)}
              className={clsx('rounded px-3 py-1.5 text-[12.5px] font-medium', v === view ? 'bg-taupe text-ivory dark:bg-sage dark:text-charcoal' : 'text-charcoal-soft hover:bg-ivory dark:text-ivory/70 dark:hover:bg-night-3')}>{t(`planning.views.${v}`)}</button>
          ))}
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-2">
        <Checkbox label={t('planning.only_mine')} checked={f.mine === '1'} onChange={(v) => set({ mine: v ? '1' : null }, false)} />
        <Checkbox label={t('planning.show.event')} checked={!hidden.includes('event')} onChange={(v) => toggle('event', v)} />
        <Checkbox label={t('planning.show.task')} checked={!hidden.includes('task')} onChange={(v) => toggle('task', v)} />
        {f.mine !== '1' && <Checkbox label={t('planning.show.date')} checked={!hidden.includes('date')} onChange={(v) => toggle('date', v)} />}
      </div>

      {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : view === 'month' ? (
        <MonthView days={days} month={cursor.slice(0, 7)} today={today} selected={cursor} entries={entries} locale={locale}
          onSelect={(d) => set({ date: d }, false)} onCreate={(d) => create(d)} onOpen={open} onMore={(d) => set({ view: 'list', date: d }, false)} />
      ) : view === 'week' ? (
        <WeekView days={days} today={today} entries={entries} onCreate={create} onOpen={open} />
      ) : (
        <Card>
          {!busyDays.length && !q.isLoading && <p className="py-10 text-center text-[13.5px] text-taupe dark:text-ivory/55">{t('planning.nothing_list', { n: LIST_DAYS })}</p>}
          <div className="divide-y divide-line dark:divide-night-3">
            {busyDays.map((d) => (
              <section key={d} className="grid gap-x-6 py-3 md:grid-cols-[210px_minmax(0,1fr)]">
                <h3 className={clsx('px-2 pt-2.5 text-[13px] font-semibold first-letter:uppercase', d === today ? 'text-taupe-dark dark:text-sage' : 'text-charcoal dark:text-ivory')}>{long(d, locale)}{d === today && ` · ${t('planning.today')}`}</h3>
                <div>{onDay(entries, d).map((e) => <EntryLine key={e.key} entry={e} onOpen={open} />)}</div>
              </section>
            ))}
          </div>
        </Card>
      )}
      <EventDrawer event={drawer} start={start} onClose={close} />
      <TaskDrawer task={task} onClose={() => setTask(null)} />
    </div>
  );
}
