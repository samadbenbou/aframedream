import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { FileSignature, LayoutTemplate, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import type { Contract, Paginated } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr, buttonClass } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { Templates } from './Templates';

export default function Contracts() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const { values: f, set, page } = useUrlFilters(['search', 'status', 'kind', 'client_id'] as const);
  const [search, setSearch] = useState(f.search);
  const [templates, setTemplates] = useState(false);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const manage = !!meta?.contract.kinds.length;
  const q = useQuery({ queryKey: ['admin', 'contracts', 'list', f, page], queryFn: () => api.get<Paginated<Contract>>('admin/contracts', { ...f, page }), placeholderData: keepPreviousData });
  return (
    <div>
      <PageHeader title={t('nav.contracts')} subtitle={t('contracts.subtitle')} actions={manage && <>
        <Button icon={<LayoutTemplate className="h-4 w-4" />} onClick={() => setTemplates(true)}>{t('contracts.templates')}</Button>
        <Link to="/admin/contracts/new" className={buttonClass('primary')}><Plus className="h-4 w-4" />{t('contracts.new')}</Link>
      </>} />
      <Card padded={false}>
        <div className="grid grid-cols-2 gap-2 border-b border-line p-3 lg:grid-cols-[1fr_auto_auto] dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('contracts.search')} className="col-span-2 lg:col-span-1" />
          <Select value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}><option value="">{t('common.all_statuses')}</option>{meta?.contract.statuses.map((s) => <option key={s} value={s}>{label('contract_status', s)}</option>)}</Select>
          <Select value={f.kind} onChange={(e) => set({ kind: e.target.value })} aria-label={t('contracts.fields.kind')}><option value="">{t('contracts.all_kinds')}</option>{['client', 'employment', 'supplier', 'other'].map((s) => <option key={s} value={s}>{label('contract_kind', s)}</option>)}</Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? <EmptyState icon={<FileSignature className="h-5 w-5" />} title={t('contracts.empty')} description={t('contracts.empty_text')} /> : (
          <>
            <Table>
              <thead><tr><Th>{t('contracts.fields.title')}</Th><Th className="hidden md:table-cell">{t('contracts.fields.signer_name')}</Th><Th className="hidden lg:table-cell">{t('contracts.fields.kind')}</Th><Th className="hidden md:table-cell">{t('common.created')}</Th><Th className="hidden sm:table-cell">{t('common.status')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((x) => {
                  const status = x.is_expired ? <Badge tone="warning">{t('contracts.expired')}</Badge> : <StatusBadge group="contract_status" value={x.status} />;
                  return (
                    <Tr key={x.id} onClick={() => navigate(`/admin/contracts/${x.id}`)}>
                      <Td className="max-w-[75vw] sm:max-w-[340px]"><Link to={`/admin/contracts/${x.id}`} onClick={(e) => e.stopPropagation()} className="block truncate font-medium hover:underline"><bdi>{x.title}</bdi></Link><bdi className="font-mono text-[11.5px] text-taupe dark:text-ivory/55">{x.reference}</bdi><span className="block truncate text-[12px] text-taupe md:hidden dark:text-ivory/55">{x.signer_name}</span><span className="mt-1 block sm:hidden">{status}</span></Td>
                      <Td className="hidden max-w-[220px] truncate md:table-cell">{x.signer_name}</Td>
                      <Td className="hidden lg:table-cell">{label('contract_kind', x.kind)}</Td>
                      <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(x.created_at, locale)}</Td>
                      <Td className="hidden sm:table-cell">{status}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>
      {templates && <Templates onClose={() => setTemplates(false)} />}
    </div>
  );
}
