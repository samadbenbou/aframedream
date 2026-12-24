import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { CalendarClock, Check, Play, Plus, RotateCcw } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated, Task, TaskStatus, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Checkbox, ErrorState, PageHeader, SearchInput, Select, Skeleton, Tabs, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { TaskDrawer } from './TaskDrawer';

const COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'done'];
const NEXT: Record<TaskStatus, { to: TaskStatus; key: string; icon: typeof Check }> = {
  todo: { to: 'in_progress', key: 'start', icon: Play },
  in_progress: { to: 'done', key: 'finish', icon: Check },
  done: { to: 'todo', key: 'reopen', icon: RotateCcw },
};

export function useMoveTask() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TaskStatus }) => api.put<Wrapped<Task>>(`admin/tasks/${id}`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'planning'] }),
    onError: (e) => toast((e as Error).message, 'error'),
  });
}

export function DueDate({ task }: { task: Task }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  if (!task.due_date) return null;
  return (
    <span className={clsx('inline-flex items-center gap-1', task.is_overdue && 'font-medium text-[#9b3d33] dark:text-[#e59a8f]')}>
      <CalendarClock className="h-3.5 w-3.5" aria-hidden />{date(task.due_date, locale)}{task.is_overdue && ` · ${t('planning.overdue')}`}
    </span>
  );
}

function TaskCard({ task, onOpen, onMove, moving }: { task: Task; onOpen: () => void; onMove: (to: TaskStatus) => void; moving: boolean }) {
  const { t } = useT();
  const next = NEXT[task.status];
  const Icon = next.icon;
  const link = task.client?.display_name ?? task.lead?.name;
  return (
    <li draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(task.id)); e.dataTransfer.effectAllowed = 'move'; }}
      className={clsx('rounded-lg border border-line bg-white p-3.5 transition-shadow hover:shadow-md dark:border-night-3 dark:bg-night-2', moving && 'opacity-50')}>
      <button type="button" onClick={onOpen} className="block w-full text-start">
        <span className={clsx('block break-words text-[13.5px] font-medium', task.status === 'done' ? 'text-taupe line-through dark:text-ivory/50' : 'text-charcoal dark:text-ivory')} dir="auto">{task.title}</span>
        {(link || task.client_project) && <span className="mt-0.5 block truncate text-[12px] text-taupe dark:text-ivory/55">{[link, task.client_project?.name].filter(Boolean).join(' · ')}</span>}
      </button>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-taupe dark:text-ivory/60">
        {task.priority !== 'normal' && <StatusBadge group="task_priority" value={task.priority} />}
        <DueDate task={task} />
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-[12px] text-taupe dark:text-ivory/60">{task.assigned_to?.name ?? t('planning.nobody')}</span>
        <Button size="sm" variant="subtle" disabled={moving} icon={<Icon className={clsx('h-3.5 w-3.5', task.status === 'todo' && 'flip-rtl')} />} onClick={() => onMove(next.to)}>{t(`planning.${next.key}`)}</Button>
      </div>
    </li>
  );
}

export default function Tasks() {
  const { t } = useT();
  const label = useEnumLabel();
  const { can, user } = useAuth();
  const meta = useMeta().data;
  const { values: f, set, params } = useUrlFilters(['search', 'assigned_to', 'priority', 'overdue', 'open', 'new'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [column, setColumn] = useState<TaskStatus>('todo');
  const [over, setOver] = useState<TaskStatus | null>(null);
  const [selected, setSelected] = useState<Task | null>(null);
  const [limits, setLimits] = useState<Record<TaskStatus, number>>({ todo: 50, in_progress: 50, done: 15 });
  const filters = { search: f.search, assigned_to: f.assigned_to, priority: f.priority, overdue: f.overdue };

  const useColumn = (status: TaskStatus) => useQuery({
    queryKey: ['admin', 'planning', 'tasks', status, filters, limits[status]],
    queryFn: () => api.get<Paginated<Task>>('admin/tasks', { ...filters, status, per_page: limits[status] }),
    placeholderData: keepPreviousData,
  });
  const lists: Record<TaskStatus, ReturnType<typeof useColumn>> = { todo: useColumn('todo'), in_progress: useColumn('in_progress'), done: useColumn('done') };
  const move = useMoveTask();

  // A notification or a search result opens one task by its number, which may not be in the lists.
  const opened = useQuery({
    queryKey: ['admin', 'planning-item', 'task', f.open], enabled: !!f.open && String(selected?.id) !== f.open, retry: false, staleTime: Infinity, gcTime: 0,
    queryFn: () => api.get<Wrapped<Task>>(`admin/tasks/${f.open}`).then((r) => r.data),
  });
  // Forgotten only once the address no longer names it, or a deleted task would be asked for again.
  useEffect(() => { if (!f.open) setSelected(null); }, [f.open]);
  const drawer = f.new ? 'new' : f.open ? (String(selected?.id) === f.open ? selected : opened.data ?? null) : null;
  const open = (task: Task) => { setSelected(task); set({ open: String(task.id) }, false); };
  const close = () => { set({ open: null, new: null, ...(params.has('client_id') || params.has('lead_id') ? ({ client_id: null, lead_id: null } as object) : {}) }, false); };

  const failed = COLUMNS.map((c) => lists[c]).find((q) => q.isError);
  return (
    <div>
      <PageHeader title={t('nav.tasks')} subtitle={t(can('planning.manage') ? 'planning.tasks_sub_all' : 'planning.tasks_sub')}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => set({ new: '1' }, false)}>{t('planning.new_task')}</Button>} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <SearchInput className="w-full sm:w-64" value={search} onChange={setSearch} placeholder={t('planning.search_tasks')} />
        <Select className="w-[calc(50%-6px)] sm:w-48" value={f.assigned_to} onChange={(e) => set({ assigned_to: e.target.value })} aria-label={t('planning.fields.assigned_to')}>
          <option value="">{t('planning.everyone')}</option>
          <option value="me">{t('planning.assigned_to_me')}</option>
          <option value="none">{t('planning.nobody')}</option>
          {meta?.users.filter((u) => u.id !== user?.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </Select>
        <Select className="w-[calc(50%-6px)] sm:w-52" value={f.priority} onChange={(e) => set({ priority: e.target.value })} aria-label={t('planning.fields.priority')}>
          <option value="">{t('planning.all_priorities')}</option>
          {meta?.planning.priorities.map((p) => <option key={p} value={p}>{label('task_priority', p)}</option>)}
        </Select>
        <Checkbox label={t('planning.only_overdue')} checked={f.overdue === '1'} onChange={(v) => set({ overdue: v ? '1' : null })} />
      </div>

      {failed ? <ErrorState error={failed.error} onRetry={() => failed.refetch()} /> : (
        <>
          <Tabs className="mb-4 md:hidden" scroll value={column} onChange={setColumn} tabs={COLUMNS.map((c) => ({ value: c, label: label('task_status', c), badge: String(lists[c].data?.meta.total ?? '') || undefined }))} />
          <div className="grid items-start gap-4 md:grid-cols-3">
            {COLUMNS.map((c) => {
              const q = lists[c];
              const tasks = q.data?.data ?? [];
              const total = q.data?.meta.total ?? 0;
              return (
                <section key={c} aria-label={label('task_status', c)}
                  onDragOver={(e) => { e.preventDefault(); setOver(c); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver(null);
                    const id = Number(e.dataTransfer.getData('text/plain'));
                    if (id && !tasks.some((x) => x.id === id) && COLUMNS.some((k) => lists[k].data?.data.some((x) => x.id === id))) move.mutate({ id, status: c });
                  }}
                  className={clsx('min-w-0 rounded-xl p-0 md:block md:bg-sand-light/40 md:p-3 md:dark:bg-night-2/50', column !== c && 'hidden', over === c && 'md:outline-2 md:outline-dashed md:outline-taupe/50')}>
                  <h2 className="mb-3 hidden items-center gap-2 px-1 text-[13px] font-semibold md:flex">
                    {label('task_status', c)}<span className="rounded-full bg-white px-2 text-[11px] leading-5 text-taupe dark:bg-night-3 dark:text-ivory/70">{total}</span>
                  </h2>
                  {q.isLoading ? <div className="space-y-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div> : !tasks.length ? (
                    <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-[13px] text-taupe dark:border-night-3 dark:text-ivory/50">{t(`planning.empty.${c}`)}</p>
                  ) : (
                    <ul className="space-y-3">
                      {tasks.map((x) => <TaskCard key={x.id} task={x} onOpen={() => open(x)} moving={move.isPending && move.variables?.id === x.id} onMove={(status) => move.mutate({ id: x.id, status })} />)}
                    </ul>
                  )}
                  {total > tasks.length && limits[c] < 100 && <Button variant="ghost" size="sm" className="mt-3 w-full" loading={q.isFetching} onClick={() => setLimits((l) => ({ ...l, [c]: 100 }))}>{t('common.load_more')}</Button>}
                </section>
              );
            })}
          </div>
        </>
      )}
      <TaskDrawer task={drawer} onClose={close} />
    </div>
  );
}
