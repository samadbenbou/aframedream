import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Paperclip, Plus, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import type { Expense, Paginated } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, EmptyState, ErrorState, Input, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { ExpenseDrawer } from './ExpenseDrawer';

type Totals = { currency: string; spent: string; pending: string; to_reimburse: string };

export default function Expenses() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  // `open` is the expense shown in the drawer (an id, or "new"), so a link can point at one of them.
  const { values: { open, ...f }, set, page } = useUrlFilters(['search', 'status', 'category', 'date_from', 'date_to', 'open'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const q = useQuery({ queryKey: ['admin', 'expenses', f, page], queryFn: () => api.get<Paginated<Expense> & { totals: Totals[] }>('admin/expenses', { ...f, page }), placeholderData: keepPreviousData });
  const totals = q.data?.totals.length ? q.data.totals : [{ currency: meta?.defaults.currency ?? 'MAD', spent: '0', pending: '0', to_reimburse: '0' }];
  return (
    <div>
      <PageHeader title={t('nav.expenses')} subtitle={t('expenses.subtitle')} actions={can('expenses.manage') && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => set({ open: 'new' }, false)}>{t('expenses.new')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(['spent', 'pending', 'to_reimburse'] as const).map((k) => (
          <Card key={k} className="p-4"><p className="text-[12px] text-taupe dark:text-ivory/55">{t(`expenses.totals.${k}`)}</p>{totals.map((x) => <p key={x.currency} className="mt-1 text-[15px] font-semibold tabular-nums sm:text-[18px]">{money(x[k], x.currency, locale)}</p>)}</Card>
        ))}
      </div>
      <Card padded={false}>
        <div className="grid grid-cols-2 gap-2 border-b border-line p-3 lg:grid-cols-[1fr_auto_auto_auto_auto] dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('expenses.search')} className="col-span-2 lg:col-span-1" />
          <Select value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}><option value="">{t('common.all_statuses')}</option><option value="to_reimburse">{t('expenses.totals.to_reimburse')}</option>{meta?.expense.statuses.map((s) => <option key={s} value={s}>{label('expense_status', s)}</option>)}</Select>
          <Select value={f.category} onChange={(e) => set({ category: e.target.value })} aria-label={t('expenses.fields.category')}><option value="">{t('expenses.all_categories')}</option>{meta?.expense.categories.map((s) => <option key={s} value={s}>{label('expense_category', s)}</option>)}</Select>
          <Input type="date" value={f.date_from} onChange={(e) => set({ date_from: e.target.value })} aria-label={t('common.date_from')} title={t('common.date_from')} />
          <Input type="date" value={f.date_to} onChange={(e) => set({ date_to: e.target.value })} aria-label={t('common.date_to')} title={t('common.date_to')} />
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? <EmptyState icon={<Wallet className="h-5 w-5" />} title={t('expenses.empty')} description={t('expenses.empty_text')} /> : (
          <>
            <Table className="max-sm:[&_table]:min-w-0">
              <thead><tr><Th>{t('expenses.fields.label')}</Th><Th className="hidden md:table-cell">{t('expenses.fields.category')}</Th><Th className="hidden lg:table-cell">{t('expenses.fields.paid_by')}</Th><Th className="hidden md:table-cell">{t('expenses.fields.spent_on')}</Th><Th className="text-end">{t('documents.total_ttc')}</Th><Th className="hidden sm:table-cell">{t('common.status')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((x) => (
                  <Tr key={x.id} onClick={() => set({ open: x.id }, false)}>
                    <Td className="max-w-[46vw] sm:max-w-[320px]"><p className="flex items-center gap-1.5 font-medium"><bdi className="truncate">{x.label}</bdi>{x.receipt_name && <Paperclip className="h-3 w-3 shrink-0 text-taupe" aria-label={t('expenses.receipt')} />}</p><p className="truncate text-[12px] text-taupe dark:text-ivory/55"><span className="md:hidden">{date(x.spent_on, locale)}{x.merchant && ' · '}</span>{x.merchant && <bdi>{x.merchant}</bdi>}</p><span className="mt-1 block sm:hidden"><ExpenseStatus expense={x} /></span></Td>
                    <Td className="hidden md:table-cell">{label('expense_category', x.category)}</Td>
                    <Td className="hidden lg:table-cell">{x.member?.full_name ?? t('expenses.company')}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] md:table-cell">{date(x.spent_on, locale)}</Td>
                    <Td className="whitespace-nowrap text-end tabular-nums">{money(x.total, x.currency, locale)}</Td>
                    <Td className="hidden sm:table-cell"><ExpenseStatus expense={x} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>
      {open && (open !== 'new' || can('expenses.manage')) && <ExpenseDrawer key={open} id={open === 'new' ? null : Number(open)} onClose={() => set({ open: null }, false)} onCreated={(id) => set({ open: id }, false)} />}
    </div>
  );
}

/** What the company paid itself has nothing to follow up. */
export function ExpenseStatus({ expense: x }: { expense: Expense }) {
  return x.member ? <StatusBadge group="expense_status" value={x.status} /> : null;
}
