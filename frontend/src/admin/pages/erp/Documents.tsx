import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, Plus, Receipt } from 'lucide-react';
import { api } from '@/lib/api';
import type { Invoice, Paginated, Quotation } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Card, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr, buttonClass } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { useClientOptions } from '../crm/ClientProjects';

export default function Documents({ kind }: { kind: 'quotation' | 'invoice' }) {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const isQ = kind === 'quotation';
  const base = isQ ? 'quotations' : 'invoices';
  const { values: f, set, page } = useUrlFilters(['search', 'status', 'client_id', 'date_from', 'date_to', 'per_page'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const clients = useClientOptions().data ?? [];
  const perPage = Number(f.per_page) || 25;
  const q = useQuery({
    queryKey: ['admin', base, f, page],
    queryFn: () => api.get<Paginated<Quotation | Invoice>>(`admin/${base}`, { search: f.search, status: f.status, client_id: f.client_id, date_from: f.date_from, date_to: f.date_to, page, per_page: perPage }),
    placeholderData: keepPreviousData,
  });
  const statuses = (isQ ? meta?.quotation_statuses : meta?.invoice_statuses) ?? [];
  const Icon = isQ ? FileSpreadsheet : Receipt;
  return (
    <div>
      <PageHeader title={t(`nav.${base}`)} subtitle={t(`${base}.subtitle`)}
        actions={can(isQ ? 'quotes.manage' : 'invoices.manage') && <Link to={`/admin/${base}/new`} className={buttonClass('primary')}><Plus className="h-4 w-4" />{t(`${base}.new`)}</Link>} />
      <Card padded={false}>
        <div className="grid grid-cols-2 gap-2 border-b border-line p-3 lg:grid-cols-[1fr_auto_auto_auto_auto] dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('documents.search')} className="col-span-2 lg:col-span-1" />
          <Select className="col-span-2 sm:col-span-1" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}>
            <option value="">{t('common.all_statuses')}</option>
            {statuses.map((s) => <option key={s} value={s}>{label(isQ ? 'quotation_status' : 'invoice_status', s)}</option>)}
          </Select>
          <Select className="col-span-2 sm:col-span-1" value={f.client_id} onChange={(e) => set({ client_id: e.target.value })} aria-label={t('documents.client')}>
            <option value="">{t('projects_erp.all_clients')}</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
          </Select>
          <Field><Input type="date" value={f.date_from} onChange={(e) => set({ date_from: e.target.value })} aria-label={t('common.date_from')} title={t('common.date_from')} /></Field>
          <Field><Input type="date" value={f.date_to} onChange={(e) => set({ date_to: e.target.value })} aria-label={t('common.date_to')} title={t('common.date_to')} /></Field>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<Icon className="h-5 w-5" />} title={t(`${base}.empty`)} description={t(`${base}.empty_text`)} />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>{t('documents.number')}</Th><Th>{t('documents.client')}</Th><Th className="hidden lg:table-cell">{t('documents.subject')}</Th>
                  <Th className="hidden md:table-cell">{t('documents.issue_date')}</Th>
                  <Th className="hidden md:table-cell">{isQ ? t('documents.valid_until') : t('documents.due_date')}</Th>
                  <Th className="text-end">{t('documents.total')}</Th>
                  {!isQ && <Th className="hidden text-end sm:table-cell">{t('documents.balance_due')}</Th>}
                  <Th>{t('common.status')}</Th>
                </tr>
              </thead>
              <tbody>
                {q.data.data.map((d) => (
                  <Tr key={d.id} onClick={() => navigate(`/admin/${base}/${d.id}`)}>
                    <Td className="whitespace-nowrap font-mono text-[12.5px]">{d.number ?? <span className="font-sans italic text-taupe">{t('invoices.draft')}</span>}</Td>
                    <Td className="min-w-36">{d.client?.display_name ?? '—'}</Td>
                    <Td className="hidden max-w-[260px] truncate lg:table-cell">{d.subject ?? '—'}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(d.issue_date, locale)}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(isQ ? (d as Quotation).valid_until : (d as Invoice).due_date, locale)}</Td>
                    <Td className="whitespace-nowrap text-end tabular-nums">{money(d.total, d.currency, locale)}</Td>
                    {!isQ && <Td className="hidden whitespace-nowrap text-end tabular-nums sm:table-cell">{money((d as Invoice).balance_due, d.currency, locale)}</Td>}
                    <Td><StatusBadge group={isQ ? 'quotation_status' : 'invoice_status'} value={d.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>
    </div>
  );
}
