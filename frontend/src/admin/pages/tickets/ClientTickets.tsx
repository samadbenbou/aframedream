import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Paginated, Ticket } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { Card, CardHeader } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

/** Tickets of one client, on the client's page. */
export function ClientTickets({ id }: { id: number }) {
  const { t } = useT();
  const { can } = useAuth();
  const q = useQuery({
    queryKey: ['admin', 'tickets', 'client', id], enabled: can('tickets.manage'),
    queryFn: () => api.get<Paginated<Ticket>>('admin/tickets', { client_id: id, per_page: 10 }).then((r) => r.data),
  });
  if (!can('tickets.manage')) return null;
  return (
    <Card>
      <CardHeader title={t('nav.tickets')} actions={<Link className="text-[12.5px] text-taupe hover:underline dark:text-ivory/60" to={`/admin/tickets?new=1&client_id=${id}`}>{t('tickets.new')}</Link>} />
      {!q.data?.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('tickets.none')}</p> : (
        <ul className="space-y-2.5">
          {q.data.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3">
              <Link to={`/admin/tickets/${x.id}`} className="min-w-0 truncate text-[13.5px] hover:underline" dir="auto">{x.subject}</Link><StatusBadge group="ticket_status" value={x.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
