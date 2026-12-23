import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Plus, Truck } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated, Supplier } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useMeta } from '../../core/meta';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr } from '../../components/ui';
import { SupplierForm } from './SupplierForm';

export function useSupplierOptions() {
  return useQuery({
    queryKey: ['admin', 'suppliers', 'options'],
    queryFn: () => api.get<Paginated<Supplier>>('admin/suppliers', { per_page: 100 }).then((r) => r.data),
    staleTime: 60_000,
  });
}

export default function Suppliers() {
  const { t } = useT();
  const label = useEnumLabel();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const { values: f, set, page } = useUrlFilters(['search', 'category', 'active', 'per_page'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [open, setOpen] = useState(false);
  const perPage = Number(f.per_page) || 25;
  const q = useQuery({
    queryKey: ['admin', 'suppliers', f, page],
    queryFn: () => api.get<Paginated<Supplier>>('admin/suppliers', { search: f.search, category: f.category, active: f.active, page, per_page: perPage }),
    placeholderData: keepPreviousData,
  });
  return (
    <div>
      <PageHeader title={t('nav.suppliers')} subtitle={t('suppliers.subtitle')}
        actions={can('purchases.manage') && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>{t('suppliers.new')}</Button>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('suppliers.search')} className="min-w-[220px] flex-1" />
          <Select className="w-auto" value={f.category} onChange={(e) => set({ category: e.target.value })} aria-label={t('suppliers.fields.category')}>
            <option value="">{t('suppliers.all_categories')}</option>
            {meta?.supplier_categories.map((c) => <option key={c} value={c}>{label('supplier_category', c)}</option>)}
          </Select>
          <Select className="w-auto" value={f.active} onChange={(e) => set({ active: e.target.value })} aria-label={t('common.status')}>
            <option value="">{t('common.all_statuses')}</option><option value="1">{t('suppliers.active')}</option><option value="0">{t('suppliers.inactive')}</option>
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<Truck className="h-5 w-5" />} title={t('suppliers.empty')} description={t('suppliers.empty_text')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('suppliers.fields.name')}</Th><Th>{t('suppliers.fields.category')}</Th><Th className="hidden md:table-cell">{t('suppliers.fields.phone')}</Th><Th className="hidden lg:table-cell">{t('suppliers.fields.city')}</Th><Th className="hidden text-end sm:table-cell">{t('nav.supplier_invoices')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((s) => (
                  <Tr key={s.id} onClick={() => navigate(`/admin/suppliers/${s.id}`)}>
                    <Td><p className="font-medium">{s.name}{!s.is_active && <Badge className="ms-2">{t('suppliers.inactive')}</Badge>}</p><p className="text-[11.5px] text-taupe"><span className="font-mono">{s.reference}</span>{s.contact_name ? ` · ${s.contact_name}` : ''}</p></Td>
                    <Td><Badge tone="sand">{label('supplier_category', s.category)}</Badge></Td>
                    <Td className="hidden md:table-cell"><span dir="ltr">{s.phone ?? '—'}</span></Td>
                    <Td className="hidden lg:table-cell">{[s.city, s.country].filter(Boolean).join(', ') || '—'}</Td>
                    <Td className="hidden text-end tabular-nums sm:table-cell">{s.invoices_count ?? 0}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>
      <SupplierForm open={open} onClose={() => setOpen(false)} onSaved={(s) => navigate(`/admin/suppliers/${s.id}`)} />
    </div>
  );
}
