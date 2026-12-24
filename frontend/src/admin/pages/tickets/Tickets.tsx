import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { LifeBuoy, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated, Ticket } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { relativeTime } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { NewTicketDrawer } from './NewTicketDrawer';

export default function Tickets() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { user } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const { values: { new: creating, ...f }, set, page } = useUrlFilters(['search', 'status', 'category', 'assigned_to', 'per_page', 'new'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  // Without a choice the list shows what still needs work; "all" is sent as no filter.
  const status = f.status || 'active';
  const perPage = Number(f.per_page) || 25;
  const q = useQuery({
    queryKey: ['admin', 'tickets', 'list', f, page], refetchInterval: 60_000, placeholderData: keepPreviousData,
    queryFn: () => api.get<Paginated<Ticket>>('admin/tickets', { ...f, status: status === 'all' ? undefined : status, page, per_page: perPage }),
  });
  return (
    <div>
      <PageHeader title={t('nav.tickets')} subtitle={t('tickets.subtitle')}
        actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => set({ new: '1' }, false)}>{t('tickets.new')}</Button>} />
      <Card padded={false}>
        <div className="grid grid-cols-2 gap-2 border-b border-line p-3 lg:grid-cols-[1fr_auto_auto_auto] dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('tickets.search')} className="col-span-2 lg:col-span-1" />
          <Select value={status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}>
            <option value="active">{t('tickets.active')}</option>
            {meta?.ticket.statuses.map((s) => <option key={s} value={s}>{label('ticket_status', s)}</option>)}
            <option value="all">{t('common.all_statuses')}</option>
          </Select>
          <Select value={f.category} onChange={(e) => set({ category: e.target.value })} aria-label={t('tickets.fields.category')}>
            <option value="">{t('tickets.all_categories')}</option>
            {meta?.ticket.categories.map((s) => <option key={s} value={s}>{label('ticket_category', s)}</option>)}
          </Select>
          <Select className="col-span-2 lg:col-span-1" value={f.assigned_to} onChange={(e) => set({ assigned_to: e.target.value })} aria-label={t('tickets.fields.assigned_to')}>
            <option value="">{t('planning.everyone')}</option>
            <option value="me">{t('tickets.mine')}</option>
            <option value="none">{t('planning.nobody')}</option>
            {meta?.users.filter((u) => u.id !== user?.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<LifeBuoy className="h-5 w-5" />} title={t('tickets.empty')} description={t('tickets.empty_text')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('tickets.fields.subject')}</Th><Th className="hidden md:table-cell">{t('tickets.fields.name')}</Th><Th className="hidden lg:table-cell">{t('tickets.fields.category')}</Th><Th className="hidden lg:table-cell">{t('tickets.fields.assigned_to')}</Th><Th className="hidden sm:table-cell">{t('tickets.last_message')}</Th><Th className="hidden sm:table-cell">{t('common.status')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((x) => (
                  <Tr key={x.id} onClick={() => navigate(`/admin/tickets/${x.id}`)}>
                    <Td className="max-w-[70vw] sm:max-w-[320px]">
                      <Link to={`/admin/tickets/${x.id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium hover:underline" dir="auto">{x.subject}</Link>
                      <span className="flex items-center gap-2 text-[11.5px] text-taupe dark:text-ivory/55"><bdi className="font-mono">{x.reference}</bdi>{(x.priority === 'high' || x.priority === 'urgent') && <StatusBadge group="task_priority" value={x.priority} />}</span>
                      <span className="block truncate text-[12px] text-taupe md:hidden dark:text-ivory/55">{x.name}</span>
                      <span className="mt-1 block sm:hidden"><StatusBadge group="ticket_status" value={x.status} /></span>
                    </Td>
                    <Td className="hidden max-w-[200px] truncate md:table-cell">{x.client?.display_name ?? x.name}</Td>
                    <Td className="hidden lg:table-cell">{label('ticket_category', x.category)}</Td>
                    <Td className="hidden lg:table-cell">{x.assigned_to?.name ?? '—'}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] sm:table-cell">{relativeTime(x.last_message_at, locale)}</Td>
                    <Td className="hidden sm:table-cell"><StatusBadge group="ticket_status" value={x.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>
      {creating && <NewTicketDrawer onClose={() => set({ new: null, ...({ client_id: null } as object) }, false)} />}
    </div>
  );
}
