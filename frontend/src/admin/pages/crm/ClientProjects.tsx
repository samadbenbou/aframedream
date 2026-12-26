import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { Client, ClientProject, Paginated, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { useUrlFilters } from '../../core/utils';
import { Button, Card, Drawer, EmptyState, ErrorState, Field, CityInput, Input, PageHeader, Pagination, ProgressBar, Select, SkeletonRows, Table, Td, Textarea, Th, Tr, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

type Form = { client_id: string; service_id: string; manager_id: string; name: string; location: string; status: string; start_date: string; end_date: string; budget: string; currency: string; progress: number; description: string };

export function useClientOptions(enabled = true) {
  return useQuery({
    enabled,
    queryKey: ['admin', 'clients', 'options'],
    queryFn: () => api.get<Paginated<Client>>('admin/clients', { per_page: 100 }).then((r) => r.data),
    staleTime: 60_000,
  });
}

export default function ClientProjects() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { values: f, set, page } = useUrlFilters(['status', 'client_id'] as const);
  const [editing, setEditing] = useState<ClientProject | 'new' | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const clients = useClientOptions().data ?? [];

  const q = useQuery({
    queryKey: ['admin', 'client-projects', f, page],
    queryFn: () => api.get<Paginated<ClientProject>>('admin/client-projects', { ...f, page, per_page: 25 }),
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    if (params.get('new') === '1') {
      setEditing('new');
      params.delete('new');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    if (!editing) return setForm(null);
    const p = editing === 'new' ? null : editing;
    setErrors({});
    setForm({
      client_id: String(p?.client?.id ?? f.client_id ?? ''), service_id: String(p?.service?.id ?? ''), manager_id: String(p?.manager?.id ?? ''),
      name: p?.name ?? '', location: p?.location ?? '', status: p?.status ?? 'planning', start_date: p?.start_date?.slice(0, 10) ?? '',
      end_date: p?.end_date?.slice(0, 10) ?? '', budget: p?.budget ?? '', currency: p?.currency ?? meta?.defaults.currency ?? 'MAD', progress: p?.progress ?? 0, description: p?.description ?? '',
    });
  }, [editing, f.client_id, meta?.defaults.currency]);

  const save = useMutation({
    mutationFn: (v: Form) => {
      const body = { ...v, client_id: Number(v.client_id) || null, service_id: Number(v.service_id) || null, manager_id: Number(v.manager_id) || null, budget: v.budget === '' ? null : Number(v.budget), start_date: v.start_date || null, end_date: v.end_date || null };
      return editing && editing !== 'new' ? api.put<Wrapped<ClientProject>>(`admin/client-projects/${editing.id}`, body) : api.post<Wrapped<ClientProject>>('admin/client-projects', body);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'client-projects'] }); qc.invalidateQueries({ queryKey: ['admin', 'clients'] }); toast(t('common.saved')); setEditing(null); },
    onError: (e) => (e instanceof ApiError && e.status === 422 ? setErrors(e.errors) : toast((e as Error).message, 'error')),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.del(`admin/client-projects/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'client-projects'] }); toast(t('common.deleted')); setEditing(null); },
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const up = (patch: Partial<Form>) => setForm((x) => (x ? { ...x, ...patch } : x));
  return (
    <div>
      <PageHeader title={t('nav.client_projects')} subtitle={t('projects_erp.subtitle')}
        actions={can('crm.manage') && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>{t('projects_erp.new')}</Button>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <Select className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}>
            <option value="">{t('common.all_statuses')}</option>
            {(meta?.client_project_statuses ?? []).map((s) => <option key={s} value={s}>{label('client_project_status', s)}</option>)}
          </Select>
          <Select className="w-auto max-w-xs" value={f.client_id} onChange={(e) => set({ client_id: e.target.value })} aria-label={t('projects_erp.client')}>
            <option value="">{t('projects_erp.all_clients')}</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<FolderKanban className="h-5 w-5" />} title={t('projects_erp.empty')} description={t('projects_erp.empty_text')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('projects_erp.name')}</Th><Th>{t('projects_erp.client')}</Th><Th>{t('common.status')}</Th><Th className="w-40">{t('projects_erp.progress')}</Th><Th className="hidden lg:table-cell">{t('projects_erp.dates')}</Th><Th className="hidden md:table-cell">{t('projects_erp.budget')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((p) => (
                  <Tr key={p.id} onClick={can('crm.manage') ? () => setEditing(p) : undefined}>
                    <Td><p className="font-medium">{p.name}</p><p className="text-[11.5px] text-taupe">{p.reference}{p.location ? ` · ${p.location}` : ''}</p></Td>
                    <Td>{p.client ? <Link onClick={(e) => e.stopPropagation()} className="hover:underline" to={`/admin/clients/${p.client.id}`}>{p.client.display_name}</Link> : '—'}</Td>
                    <Td><StatusBadge group="project_status" value={p.status} /></Td>
                    <Td><div className="flex items-center gap-2"><ProgressBar value={p.progress} /><span className="w-9 text-end text-[12px] tabular-nums">{p.progress}%</span></div></Td>
                    <Td className="hidden text-[12.5px] lg:table-cell">{date(p.start_date, locale)} → {date(p.end_date, locale)}</Td>
                    <Td className="hidden tabular-nums md:table-cell">{p.budget ? money(p.budget, p.currency, locale) : '—'}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>

      <Drawer open={!!form} onClose={() => setEditing(null)} title={editing === 'new' ? t('projects_erp.new') : t('projects_erp.edit')}
        footer={<>
          {editing && editing !== 'new' && <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('projects_erp.delete_title'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(editing.id); }}>{t('common.delete')}</Button>}
          <Button onClick={() => setEditing(null)}>{t('common.cancel')}</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => form && save.mutate(form)}>{t('common.save')}</Button>
        </>}>
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('projects_erp.name')} required error={errors.name?.[0]} className="sm:col-span-2"><Input value={form.name} onChange={(e) => up({ name: e.target.value })} /></Field>
            <Field label={t('projects_erp.client')} required error={errors.client_id?.[0]}><Select value={form.client_id} onChange={(e) => up({ client_id: e.target.value })}><option value="">—</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.display_name}</option>)}</Select></Field>
            <Field label={t('leads.fields.service')}><Select value={form.service_id} onChange={(e) => up({ service_id: e.target.value })}><option value="">—</option>{meta?.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</Select></Field>
            <Field label={t('projects_erp.manager')}><Select value={form.manager_id} onChange={(e) => up({ manager_id: e.target.value })}><option value="">—</option>{meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field>
            <Field label={t('common.status')}><Select value={form.status} onChange={(e) => up({ status: e.target.value })}>{(meta?.client_project_statuses ?? ['planning']).map((s) => <option key={s} value={s}>{label('client_project_status', s)}</option>)}</Select></Field>
            <Field label={t('projects_erp.location')} className="sm:col-span-2"><CityInput value={form.location} onChange={(e) => up({ location: e.target.value })} /></Field>
            <Field label={t('projects_erp.start_date')}><Input type="date" value={form.start_date} onChange={(e) => up({ start_date: e.target.value })} /></Field>
            <Field label={t('projects_erp.end_date')} error={errors.end_date?.[0]}><Input type="date" value={form.end_date} onChange={(e) => up({ end_date: e.target.value })} /></Field>
            <Field label={t('projects_erp.budget')}><Input type="number" min={0} step="0.01" value={form.budget} onChange={(e) => up({ budget: e.target.value })} /></Field>
            <Field label={t('common.currency')}><Select value={form.currency} onChange={(e) => up({ currency: e.target.value })}>{(meta?.currencies ?? ['MAD', 'EUR']).map((c) => <option key={c}>{c}</option>)}</Select></Field>
            <Field label={`${t('projects_erp.progress')} — ${form.progress}%`} className="sm:col-span-2"><input type="range" min={0} max={100} step={5} value={form.progress} onChange={(e) => up({ progress: Number(e.target.value) })} className="accent-taupe dark:accent-sage" /></Field>
            <Field label={t('common.description')} className="sm:col-span-2"><Textarea rows={4} value={form.description} onChange={(e) => up({ description: e.target.value })} /></Field>
          </div>
        )}
      </Drawer>
    </div>
  );
}
