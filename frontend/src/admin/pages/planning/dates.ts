/** Calendar days in the reader's own time zone, written YYYY-MM-DD so that they compare as text. */
import type { CalendarData, CalendarEvent, CalendarDate, Task } from '@/lib/types';

const pad = (n: number) => String(n).padStart(2, '0');
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const timeOf = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** Midnight of a day, local time ("new Date('2027-01-05')" would be midnight in UTC). */
export function toDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(toDate(v).getTime());
export function addDays(day: string, n: number): string {
  const d = toDate(day);
  d.setDate(d.getDate() + n);
  return dayOf(d);
}
/** Same day of another month, or that month's last day. */
export function addMonths(day: string, n: number): string {
  const d = toDate(day);
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
  return dayOf(new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last)));
}
export const weekStart = (day: string) => addDays(day, -((toDate(day).getDay() + 6) % 7));
export const range = (from: string, count: number) => Array.from({ length: count }, (_, i) => addDays(from, i));
/** Whole weeks, Monday to Sunday, that cover the month of a day. */
export function monthDays(day: string): string[] {
  const first = `${day.slice(0, 8)}01`;
  const start = weekStart(first);
  const last = addDays(addMonths(first, 1), -1);
  const weeks = Math.ceil((Math.round((toDate(last).getTime() - toDate(start).getTime()) / 86_400_000) + 1) / 7);
  return range(start, weeks * 7);
}

export type EntryKind = 'event' | 'task' | CalendarDate['kind'];
/** One thing to draw in the calendar, whatever it comes from. */
export interface Entry {
  key: string; kind: EntryKind; type: string; title: string; first: string; last: string;
  /** Missing for things that take the whole day. */
  start?: Date; end?: Date; done?: boolean; event?: CalendarEvent; task?: Task; url?: string;
}

export function toEntries(data: CalendarData | undefined): Entry[] {
  if (!data) return [];
  const events = data.events.map((e): Entry => {
    const base = { key: `event-${e.id}`, kind: 'event' as const, type: e.type, title: e.title, event: e };
    if (e.all_day) return { ...base, first: e.starts_at, last: e.ends_at };
    const start = new Date(e.starts_at);
    const end = new Date(e.ends_at);
    // An event that stops at midnight does not take place on the next day.
    const last = end > start ? new Date(end.getTime() - 1) : end;
    return { ...base, first: dayOf(start), last: dayOf(last), start, end };
  });
  const tasks = data.tasks.map((x): Entry => ({ key: `task-${x.id}`, kind: 'task', type: 'task', title: x.title, first: x.due_date!, last: x.due_date!, done: x.status === 'done', task: x }));
  const dates = data.dates.map((x): Entry => {
    const base = { key: `${x.kind}-${x.id}`, kind: x.kind, type: x.kind, title: x.title, url: x.url };
    if (isDay(x.at)) return { ...base, first: x.at, last: x.until ?? x.at };
    const start = new Date(x.at);
    return { ...base, first: dayOf(start), last: dayOf(start), start, end: new Date(start.getTime() + 30 * 60_000) };
  });
  return [...events, ...tasks, ...dates].sort((a, b) => Number(!!a.start) - Number(!!b.start) || (a.start?.getTime() ?? 0) - (b.start?.getTime() ?? 0) || a.title.localeCompare(b.title));
}

export const onDay = (entries: Entry[], day: string) => entries.filter((e) => e.first <= day && e.last >= day);
