import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Building2, Plus, ScanLine } from 'lucide-react';
import { api } from '@/lib/api';
import type { Client, Paginated } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr } from '../../components/ui';
import { ClientForm } from './ClientForm';
import type { CardFields } from './readCard';

const ScanClient = lazy(() => import('./ScanClient'));

export default function Clients() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const { values: f, set, page } = useUrlFilters(['search', 'type', 'country', 'per_page'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);
  const [prefill, setPrefill] = useState<CardFields | null>(null);
  const perPage = Number(f.per_page) || 25;
  const q = useQuery({
    queryKey: ['admin', 'clients', f, page],
    queryFn: () => api.get<Paginated<Client>>('admin/clients', { search: f.search, type: f.type, country: f.country, page, per_page: perPage }),
    placeholderData: keepPreviousData,
  });
  return (
    <div>
      <PageHeader title={t('nav.clients')} subtitle={q.data ? t('clients.count', { count: q.data.meta.total }) : undefined}
        actions={can('crm.manage') && <><Button icon={<ScanLine className="h-4 w-4" />} onClick={() => setScan(true)}>{t('scan.button')}</Button><Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => { setPrefill(null); setOpen(true); }}>{t('clients.new')}</Button></>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('clients.search')} className="min-w-[220px] flex-1" />
          <Select className="w-auto" value={f.type} onChange={(e) => set({ type: e.target.value })} aria-label={t('clients.fields.type')}>
            <option value="">{t('common.all_types')}</option><option value="individual">{t('enums.client_type.individual')}</option><option value="company">{t('enums.client_type.company')}</option>
          </Select>
          <Select className="w-auto" value={f.country} onChange={(e) => set({ country: e.target.value })} aria-label={t('clients.fields.country')}>
            <option value="">{t('common.all_countries')}</option>{meta?.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<Building2 className="h-5 w-5" />} title={t('clients.empty')} description={t('clients.empty_text')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('clients.fields.name')}</Th><Th>{t('clients.fields.type')}</Th><Th className="hidden md:table-cell">{t('clients.fields.email')}</Th><Th className="hidden md:table-cell">{t('clients.fields.phone')}</Th><Th className="hidden lg:table-cell">{t('clients.fields.city')}</Th><Th>{t('common.created')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((c) => (
                  <Tr key={c.id} onClick={() => navigate(`/admin/clients/${c.id}`)}>
                    <Td><p className="font-medium">{c.display_name}</p><p className="font-mono text-[11.5px] text-taupe">{c.reference}</p></Td>
                    <Td><Badge tone={c.type === 'company' ? 'taupe' : 'sand'}>{label('client_type', c.type)}</Badge></Td>
                    <Td className="hidden md:table-cell" ><span dir="ltr">{c.email ?? '—'}</span></Td>
                    <Td className="hidden md:table-cell"><span dir="ltr">{c.phone ?? '—'}</span></Td>
                    <Td className="hidden lg:table-cell">{[c.city, c.country].filter(Boolean).join(', ') || '—'}</Td>
                    <Td className="text-[12.5px]">{date(c.created_at, locale)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>
      {scan && <Suspense fallback={null}><ScanClient onClose={() => setScan(false)} onNew={(fields) => { setPrefill(fields); setScan(false); setOpen(true); }} /></Suspense>}
      <ClientForm open={open} prefill={prefill} onClose={() => setOpen(false)} onSaved={(c) => navigate(`/admin/clients/${c.id}`)} />
    </div>
  );
}
