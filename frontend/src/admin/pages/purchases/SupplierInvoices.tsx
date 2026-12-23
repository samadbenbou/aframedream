import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Paperclip, Plus, ReceiptText } from 'lucide-react';
import { api } from '@/lib/api';
import type { Paginated, PurchaseTotals, SupplierInvoice } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { date, money } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { useSupplierOptions } from './Suppliers';
import { SupplierInvoiceDrawer } from './SupplierInvoiceDrawer';
import { TotalsTiles } from './TotalsTiles';

export default function SupplierInvoices() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  // `open` holds the invoice shown in the drawer (an id, or "new"), so a link can point at one invoice.
  const { values: { open, ...f }, set, page } = useUrlFilters(['search', 'status', 'supplier_id', 'date_from', 'date_to', 'per_page', 'open'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const suppliers = useSupplierOptions().data ?? [];
  const perPage = Number(f.per_page) || 25;
  const q = useQuery({
    queryKey: ['admin', 'supplier-invoices', f, page],
    queryFn: () => api.get<Paginated<SupplierInvoice> & { totals: PurchaseTotals[] }>('admin/supplier-invoices', { ...f, page, per_page: perPage }),
    placeholderData: keepPreviousData,
  });
  return (
    <div>
      <PageHeader title={t('nav.supplier_invoices')} subtitle={t('purchases.subtitle')}
        actions={can('purchases.manage') && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => set({ open: 'new' }, false)}>{t('purchases.new')}</Button>} />
      {q.data && <TotalsTiles totals={q.data.totals} />}
      <Card padded={false}>
        <div className="grid grid-cols-2 gap-2 border-b border-line p-3 lg:grid-cols-[1fr_auto_auto_auto_auto] dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('purchases.search')} className="col-span-2 lg:col-span-1" />
          <Select className="col-span-2 sm:col-span-1" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}>
            <option value="">{t('common.all_statuses')}</option>
            <option value="open">{t('purchases.to_pay')}</option>
            {['overdue', 'unpaid', 'partially_paid', 'paid', 'cancelled'].map((s) => <option key={s} value={s}>{label('supplier_invoice_status', s)}</option>)}
          </Select>
          <Select className="col-span-2 sm:col-span-1" value={f.supplier_id} onChange={(e) => set({ supplier_id: e.target.value })} aria-label={t('purchases.fields.supplier')}>
            <option value="">{t('purchases.all_suppliers')}</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Field><Input type="date" value={f.date_from} onChange={(e) => set({ date_from: e.target.value })} aria-label={t('common.date_from')} title={t('common.date_from')} /></Field>
          <Field><Input type="date" value={f.date_to} onChange={(e) => set({ date_to: e.target.value })} aria-label={t('common.date_to')} title={t('common.date_to')} /></Field>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<ReceiptText className="h-5 w-5" />} title={t('purchases.empty')} description={t('purchases.empty_text')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('purchases.fields.supplier')}</Th><Th className="hidden lg:table-cell">{t('documents.project')}</Th><Th className="hidden md:table-cell">{t('documents.issue_date')}</Th><Th className="hidden md:table-cell">{t('documents.due_date')}</Th><Th className="text-end">{t('documents.total')}</Th><Th className="hidden text-end sm:table-cell">{t('documents.balance_due')}</Th><Th>{t('common.status')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((i) => (
                  <Tr key={i.id} onClick={() => set({ open: i.id }, false)}>
                    <Td><p className="font-medium">{i.supplier?.name}</p><p className="flex items-center gap-1 text-[11.5px] text-taupe"><bdi className="font-mono">{i.supplier_number}</bdi>{i.attachment_name && <Paperclip className="h-3 w-3" aria-label={t('purchases.attachment')} />}</p></Td>
                    <Td className="hidden max-w-[220px] truncate lg:table-cell">{i.client_project?.name ?? '—'}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(i.issue_date, locale)}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(i.due_date, locale)}</Td>
                    <Td className="whitespace-nowrap text-end tabular-nums">{money(i.total, i.currency, locale)}</Td>
                    <Td className="hidden whitespace-nowrap text-end tabular-nums sm:table-cell">{money(i.status === 'cancelled' ? 0 : i.balance_due, i.currency, locale)}</Td>
                    <Td><StatusBadge group="supplier_invoice_status" value={i.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>
      {open && (open !== 'new' || can('purchases.manage')) && (
        <SupplierInvoiceDrawer key={open} id={open === 'new' ? null : Number(open)} supplierId={f.supplier_id} onClose={() => set({ open: null }, false)} onCreated={(id) => set({ open: id }, false)} />
      )}
    </div>
  );
}
