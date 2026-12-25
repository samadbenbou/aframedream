import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { Contract, Paginated } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT } from '../../core/i18n';
import { Card, CardHeader } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

/** Contracts of one client, on the client's page. */
export function ClientContracts({ id }: { id: number }) {
  const { t } = useT();
  const { can } = useAuth();
  const q = useQuery({
    queryKey: ['admin', 'contracts', 'list', 'client', id], enabled: can('contracts.view'),
    queryFn: () => api.get<Paginated<Contract>>('admin/contracts', { client_id: id, per_page: 10 }).then((r) => r.data),
  });
  if (!can('contracts.view')) return null;
  return (
    <Card>
      <CardHeader title={t('nav.contracts')} actions={can('contracts.manage') && <Link className="text-[12.5px] text-taupe hover:underline dark:text-ivory/60" to={`/admin/contracts/new?kind=client&client_id=${id}`}>{t('contracts.new')}</Link>} />
      {!q.data?.length ? <p className="text-[13px] text-taupe dark:text-ivory/55">{t('contracts.none')}</p> : (
        <ul className="space-y-2.5">
          {q.data.map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-3">
              <Link to={`/admin/contracts/${x.id}`} className="min-w-0 truncate text-[13.5px] hover:underline" dir="auto">{x.title}</Link><StatusBadge group="contract_status" value={x.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
