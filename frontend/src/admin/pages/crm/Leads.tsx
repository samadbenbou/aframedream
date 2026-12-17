import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { Columns3, Download, Filter, List, Plus, UserSquare2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { LOCALES, LOCALE_META } from '@/lib/locales';
import type { Lead, LeadStatus, Paginated } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, relativeTime } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { LeadForm } from './LeadForm';

const FILTERS = ['search', 'status', 'type', 'source', 'country', 'locale', 'budget_range', 'service_id', 'assigned_to', 'date_from', 'date_to', 'sort', 'per_page', 'view'] as const;

export default function Leads() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const { values: f, set, page, clear } = useUrlFilters(FILTERS);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  const [showFilters, setShowFilters] = useState(() => FILTERS.some((k) => !['search', 'sort', 'per_page', 'view'].includes(k) && f[k]));
  const [formOpen, setFormOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const view = f.view === 'board' ? 'board' : 'list';
  const perPage = Number(f.per_page) || 25;
  const sort = f.sort || '-created_at';

  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const query = useMemo(() => {
    const q: Record<string, string | number> = {};
    for (const k of FILTERS) if (f[k] && k !== 'view' && k !== 'per_page') q[k] = f[k];
    return q;
  }, [f]);

  const list = useQuery({
    queryKey: ['admin', 'leads', query, page, perPage, view],
    queryFn: () => api.get<Paginated<Lead>>('admin/leads', { ...query, page: view === 'board' ? 1 : page, per_page: view === 'board' ? 100 : perPage }),
    placeholderData: keepPreviousData,
  });

  const move = useMutation({
    mutationFn: ({ id, status }: { id: number; status: LeadStatus }) => api.put(`admin/leads/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin', 'leads'] });
      toast(t('leads.status_updated'));
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const exportCsv = async () => {
    setExporting(true);
    try {
      await api.download('admin/leads/export', query, `leads-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const toggleSort = (key: string) => set({ sort: sort === `-${key}` ? key : `-${key}` });
  const sortState = (key: string) => (sort === key ? 'asc' : sort === `-${key}` ? 'desc' : null);
  const activeFilterCount = FILTERS.filter((k) => !['search', 'sort', 'per_page', 'view'].includes(k) && f[k]).length;
  const budgetOptions = [...(meta?.budget_options ?? []), ...(meta?.contact_budget_options ?? [])];
  const statuses = meta?.lead.statuses ?? ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

  return (
    <div>
      <PageHeader
        title={t('nav.leads')}
        subtitle={list.data ? t('leads.count', { count: list.data.meta.total }) : t('leads.subtitle')}
        actions={
          <>
            <div className="inline-flex rounded-md border border-line bg-white p-0.5 dark:border-night-3 dark:bg-night-2" role="group" aria-label={t('leads.view')}>
              <button type="button" onClick={() => set({ view: null })} aria-pressed={view === 'list'} className={clsx('inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[12.5px]', view === 'list' ? 'bg-sand-light text-charcoal dark:bg-night-3 dark:text-ivory' : 'text-taupe')}><List className="h-4 w-4" />{t('leads.list')}</button>
              <button type="button" onClick={() => set({ view: 'board' })} aria-pressed={view === 'board'} className={clsx('inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-[12.5px]', view === 'board' ? 'bg-sand-light text-charcoal dark:bg-night-3 dark:text-ivory' : 'text-taupe')}><Columns3 className="h-4 w-4" />{t('leads.pipeline')}</button>
            </div>
            {can('crm.export') && <Button icon={<Download className="h-4 w-4" />} loading={exporting} onClick={exportCsv}>{t('common.export_csv')}</Button>}
            {can('crm.manage') && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setFormOpen(true)}>{t('leads.new')}</Button>}
          </>
        }
      />

      <Card padded={false}>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('leads.search')} className="min-w-[220px] flex-1" />
          <Select className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('leads.fields.status')}>
            <option value="">{t('leads.all_statuses')}</option>
            {statuses.map((s) => <option key={s} value={s}>{label('lead_status', s)}</option>)}
          </Select>
          <Select className="w-auto" value={f.type} onChange={(e) => set({ type: e.target.value })} aria-label={t('leads.fields.type')}>
            <option value="">{t('leads.all_types')}</option>
            <option value="client">{label('lead_type', 'client')}</option>
            <option value="investor">{label('lead_type', 'investor')}</option>
          </Select>
          <Button variant={showFilters ? 'subtle' : 'secondary'} icon={<Filter className="h-4 w-4" />} onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            {t('common.filters')}{activeFilterCount > 0 && <Badge tone="dark">{activeFilterCount}</Badge>}
          </Button>
          {(activeFilterCount > 0 || f.search) && <Button variant="ghost" icon={<X className="h-4 w-4" />} onClick={() => { setSearch(''); clear(); }}>{t('common.reset')}</Button>}
        </div>
        {showFilters && (
          <div className="grid gap-3 border-b border-line bg-ivory/50 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-night-3 dark:bg-night/30">
            <Field label={t('leads.fields.source')}><Select value={f.source} onChange={(e) => set({ source: e.target.value })}><option value="">{t('common.all')}</option>{meta?.lead.sources.map((s) => <option key={s} value={s}>{label('lead_source', s)}</option>)}</Select></Field>
            <Field label={t('leads.fields.country')}><Select value={f.country} onChange={(e) => set({ country: e.target.value })}><option value="">{t('common.all')}</option>{meta?.countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</Select></Field>
            <Field label={t('leads.fields.locale')}><Select value={f.locale} onChange={(e) => set({ locale: e.target.value })}><option value="">{t('common.all')}</option>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
            <Field label={t('leads.fields.budget')}><Select value={f.budget_range} onChange={(e) => set({ budget_range: e.target.value })}><option value="">{t('common.all')}</option>{budgetOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select></Field>
            <Field label={t('leads.fields.service')}><Select value={f.service_id} onChange={(e) => set({ service_id: e.target.value })}><option value="">{t('common.all')}</option>{meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</Select></Field>
            <Field label={t('leads.fields.assigned_to')}><Select value={f.assigned_to} onChange={(e) => set({ assigned_to: e.target.value })}><option value="">{t('common.all')}</option><option value="none">{t('leads.unassigned')}</option>{meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
            <Field label={t('common.date_from')}><Input type="date" value={f.date_from} onChange={(e) => set({ date_from: e.target.value })} /></Field>
            <Field label={t('common.date_to')}><Input type="date" value={f.date_to} onChange={(e) => set({ date_to: e.target.value })} /></Field>
          </div>
        )}

        {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : list.isLoading ? <SkeletonRows /> : !list.data?.data.length ? (
          <EmptyState icon={<UserSquare2 className="h-5 w-5" />} title={activeFilterCount || f.search ? t('common.no_results') : t('leads.empty')} description={activeFilterCount || f.search ? t('common.no_results_text') : t('leads.empty_text')} />
        ) : view === 'board' ? (
          <div className="relative flex gap-3 overflow-x-auto p-4">
            {statuses.map((s) => {
              const items = list.data!.data.filter((l) => l.status === s);
              return (
                <div key={s} className="flex w-64 shrink-0 flex-col rounded-lg bg-ivory/70 p-2 dark:bg-night/40"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { const id = Number(e.dataTransfer.getData('text/lead')); if (id) move.mutate({ id, status: s }); }}>
                  <div className="mb-2 flex items-center justify-between px-1.5 py-1">
                    <StatusBadge group="lead_status" value={s} />
                    <span className="text-[12px] tabular-nums text-taupe">{items.length}</span>
                  </div>
                  <div className="flex min-h-[80px] flex-col gap-2">
                    {items.map((l) => (
                      <div key={l.id} draggable={can('crm.manage')} onDragStart={(e) => e.dataTransfer.setData('text/lead', String(l.id))}
                        className="rounded-md border border-line bg-white p-3 shadow-sm dark:border-night-3 dark:bg-night-2">
                        <Link to={`/admin/leads/${l.id}`} className="block text-[13px] font-medium text-charcoal hover:underline dark:text-ivory">{l.full_name}</Link>
                        <p className="mt-0.5 truncate text-[11.5px] text-taupe dark:text-ivory/55">{label('lead_source', l.source)} · {relativeTime(l.created_at, locale)}</p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <StatusBadge group="lead_type" value={l.type} />
                          {can('crm.manage') && (
                            <select aria-label={t('leads.move_to')} className="max-w-[110px] rounded border border-line bg-transparent px-1 py-0.5 text-[11px] text-taupe dark:border-night-3"
                              value={l.status} onChange={(e) => move.mutate({ id: l.id, status: e.target.value as LeadStatus })}>
                              {statuses.map((x) => <option key={x} value={x}>{label('lead_status', x)}</option>)}
                            </select>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th onClick={() => toggleSort('full_name')} sorted={sortState('full_name')}>{t('leads.fields.full_name')}</Th>
                  <Th>{t('leads.fields.type')}</Th>
                  <Th>{t('leads.fields.source')}</Th>
                  <Th className="hidden xl:table-cell">{t('leads.fields.service')}</Th>
                  <Th className="hidden md:table-cell">{t('leads.fields.country')}</Th>
                  <Th className="hidden lg:table-cell">{t('leads.fields.budget')}</Th>
                  <Th onClick={() => toggleSort('status')} sorted={sortState('status')}>{t('leads.fields.status')}</Th>
                  <Th className="hidden lg:table-cell">{t('leads.fields.assigned_to')}</Th>
                  <Th onClick={() => toggleSort('created_at')} sorted={sortState('created_at')}>{t('common.created')}</Th>
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((l) => (
                  <Tr key={l.id} onClick={() => navigate(`/admin/leads/${l.id}`)}>
                    <Td>
                      <p className="font-medium">{l.full_name}</p>
                      <p className="text-[12px] text-taupe dark:text-ivory/55" dir="ltr">{l.email}</p>
                    </Td>
                    <Td><StatusBadge group="lead_type" value={l.type} /></Td>
                    <Td className="text-[12.5px]">{label('lead_source', l.source)}</Td>
                    <Td className="hidden text-[12.5px] xl:table-cell">{l.service?.title ?? '—'}</Td>
                    <Td className="hidden md:table-cell"><span className="text-[12.5px]">{l.country ?? '—'}</span> <span className="ms-1 text-[11px] uppercase text-taupe-light">{l.locale}</span></Td>
                    <Td className="hidden min-w-36 text-[12.5px] lg:table-cell">{l.budget_label ?? '—'}</Td>
                    <Td><StatusBadge group="lead_status" value={l.status} /></Td>
                    <Td className="hidden text-[12.5px] lg:table-cell">{l.assigned_to?.name ?? <span className="text-taupe-light">—</span>}</Td>
                    <Td className="whitespace-nowrap text-[12.5px]" ><span title={date(l.created_at, locale)}>{relativeTime(l.created_at, locale)}</span></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={list.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>
      <LeadForm open={formOpen} onClose={() => setFormOpen(false)} onSaved={(l) => navigate(`/admin/leads/${l.id}`)} />
    </div>
  );
}
