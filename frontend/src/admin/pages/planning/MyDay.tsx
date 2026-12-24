import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/locales';
import type { CalendarData, Paginated, Task, Wrapped } from '@/lib/types';
import { useT } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { Card, CardHeader } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { TaskDrawer } from './TaskDrawer';
import { DueDate, useMoveTask } from './Tasks';
import { entryStyle } from './entryStyle';
import { addDays, dayOf, timeOf, toDate, toEntries } from './dates';

/** Tasks in a card: a round button finishes one, its title opens it. */
export function TaskList({ tasks, onOpen }: { tasks: Task[]; onOpen: (t: Task) => void }) {
  const { t } = useT();
  const move = useMoveTask();
  return (
    <ul className="divide-y divide-line dark:divide-night-3">
      {tasks.map((x) => (
        <li key={x.id} className="flex items-center gap-3 py-2.5">
          <button type="button" disabled={move.isPending} onClick={() => move.mutate({ id: x.id, status: 'done' })} aria-label={`${t('planning.finish')}: ${x.title}`} title={t('planning.finish')}
            className="group flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-taupe/50 text-transparent hover:bg-taupe hover:text-ivory dark:border-ivory/40 dark:hover:bg-sage dark:hover:text-charcoal"><Check className="h-3 w-3" /></button>
          <button type="button" onClick={() => onOpen(x)} className="min-w-0 flex-1 text-start">
            <span className="block truncate text-[13.5px] font-medium" dir="auto">{x.title}</span>
            <span className="block text-[12px] text-taupe dark:text-ivory/55">{x.due_date ? <DueDate task={x} /> : t('planning.no_date')}</span>
          </button>
          {(x.priority === 'high' || x.priority === 'urgent') && <StatusBadge group="task_priority" value={x.priority} />}
        </li>
      ))}
    </ul>
  );
}

/** The reader's own next days, on the overview page. */
export function MyDay() {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const navigate = useNavigate();
  const [task, setTask] = useState<Task | null>(null);
  const today = dayOf(new Date());
  const to = addDays(today, 6);
  const calendar = useQuery({
    queryKey: ['admin', 'planning', 'calendar', today, to, '1'], refetchInterval: 120_000,
    queryFn: () => api.get<Wrapped<CalendarData>>('admin/calendar', { from: today, to, mine: true }).then((r) => r.data),
  });
  const tasks = useQuery({
    queryKey: ['admin', 'planning', 'tasks', 'mine'], refetchInterval: 120_000,
    queryFn: () => api.get<Paginated<Task>>('admin/tasks', { assigned_to: 'me', status: 'open', per_page: 5 }).then((r) => r.data),
  });
  const now = new Date();
  const events = toEntries(calendar.data).filter((e) => e.event && e.last >= today && e.first <= to && (!e.end || e.end > now))
    .sort((a, b) => a.first.localeCompare(b.first) || (a.start?.getTime() ?? 0) - (b.start?.getTime() ?? 0)).slice(0, 5);
  const all = 'text-[12.5px] text-taupe hover:text-charcoal dark:text-ivory/60 dark:hover:text-ivory';
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-2">
      <Card>
        <CardHeader className="mb-2" title={t('planning.my_events')} actions={<Link className={all} to="/admin/calendar">{t('nav.calendar')}</Link>} />
        {!events.length ? <p className="py-3 text-[13px] text-taupe dark:text-ivory/55">{t(calendar.isLoading ? 'planning.loading' : 'planning.no_events')}</p> : (
          <ul className="divide-y divide-line dark:divide-night-3">
            {events.map((e) => (
              <li key={e.key}>
                <button type="button" onClick={() => navigate(`/admin/calendar?open=${e.event!.id}`)} className="flex w-full items-center gap-3 py-2.5 text-start">
                  <span className={`h-3 w-3 shrink-0 rounded-full ${entryStyle(e)}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium" dir="auto">{e.title}</span>
                    <span className="block truncate text-[12px] text-taupe first-letter:uppercase dark:text-ivory/55">
                      {e.first <= today ? t('planning.today') : formatDate(toDate(e.first), locale, { weekday: 'long', day: 'numeric', month: 'short' })}
                      {' · '}{e.start ? <bdi dir="ltr">{timeOf(e.start)}</bdi> : t('planning.all_day')}{e.event!.location ? ` · ${e.event!.location}` : ''}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card>
        <CardHeader className="mb-2" title={t('planning.my_tasks')} actions={<Link className={all} to="/admin/tasks?assigned_to=me">{t('common.view_all')}</Link>} />
        {!tasks.data?.length ? <p className="py-3 text-[13px] text-taupe dark:text-ivory/55">{t(tasks.isLoading ? 'planning.loading' : 'planning.no_open_task')}</p> : <TaskList tasks={tasks.data} onOpen={setTask} />}
      </Card>
      <TaskDrawer task={task} onClose={() => setTask(null)} />
    </div>
  );
}
