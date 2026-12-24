import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Paginated, Task } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { Card, CardHeader } from '../../components/ui';
import { TaskList } from './MyDay';
import { TaskDrawer } from './TaskDrawer';

/** Open tasks of a client or a lead, shown on its page, with links to plan something for it. */
export function LinkedTasks({ field, id }: { field: 'client_id' | 'lead_id'; id: number }) {
  const { t } = useT();
  const { can } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const q = useQuery({
    queryKey: ['admin', 'planning', 'linked', field, id], enabled: can('planning.use'),
    queryFn: () => api.get<Paginated<Task>>('admin/tasks', { [field]: id, status: 'open', per_page: 20 }).then((r) => r.data),
  });
  if (!can('planning.use')) return null;
  const link = 'text-[12.5px] text-taupe hover:underline dark:text-ivory/60';
  return (
    <Card>
      <CardHeader title={t('nav.tasks')} actions={
        <>
          <Link className={link} to={`/admin/calendar?new=1&${field}=${id}`}>{t('planning.new_event')}</Link>
          <Link className={link} to={`/admin/tasks?new=1&${field}=${id}`}>{t('planning.new_task')}</Link>
        </>
      } />
      {!q.data?.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('planning.no_open_task')}</p> : <TaskList tasks={q.data} onOpen={setTask} />}
      <TaskDrawer task={task} onClose={() => setTask(null)} />
    </Card>
  );
}
