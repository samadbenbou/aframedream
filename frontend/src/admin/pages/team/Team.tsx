import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HardHat, Plus, Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { ClientProject, Paginated, TeamMember, Wrapped } from '@/lib/types';
import { useAuth } from '../../core/auth';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useMeta } from '../../core/meta';
import { date, money } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { Button, Card, Checkbox, CityInput, Drawer, EmptyState, ErrorState, Field, Input, PageHeader, Pagination, SearchInput, PhoneInput, Select, SkeletonRows, Table, Td, Textarea, Th, Tr, useConfirm, useToast } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { MemberFiles, MemberPhoto } from './MemberFiles';

const TEXT = ['full_name', 'job_title', 'email', 'phone', 'city', 'address', 'national_id', 'cnss_number', 'hire_date', 'end_date', 'pay_amount', 'leave_days_per_year', 'emergency_contact', 'notes'] as const;
type Form = Record<(typeof TEXT)[number] | 'department' | 'contract_type' | 'status' | 'pay_period' | 'user_id', string> & { project_ids: number[] };

const toForm = (m: TeamMember | null): Form => ({
  ...(Object.fromEntries(TEXT.map((k) => [k, m?.[k] ?? ''])) as Record<(typeof TEXT)[number], string>),
  leave_days_per_year: String(m?.leave_days_per_year ?? 18), department: m?.department ?? 'construction', contract_type: m?.contract_type ?? 'permanent', status: m?.status ?? 'active', pay_period: m?.pay_period ?? 'month',
  user_id: String(m?.user?.id ?? ''), project_ids: m?.projects?.map((p) => p.id) ?? [],
});

export default function Team() {
  const { t } = useT();
  const label = useEnumLabel();
  const { locale } = useAdminLocale();
  const { can } = useAuth();
  const meta = useMeta().data;
  const toast = useToast();
  const confirm = useConfirm();
  const qc = useQueryClient();
  const manage = can('team.manage');
  const { values: f, set, page } = useUrlFilters(['search', 'department', 'status', 'per_page'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => {
    if (debounced !== f.search) set({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  const [editing, setEditing] = useState<TeamMember | 'new' | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const perPage = Number(f.per_page) || 25;
  const q = useQuery({
    queryKey: ['admin', 'team', f, page],
    queryFn: () => api.get<Paginated<TeamMember>>('admin/team-members', { ...f, page, per_page: perPage }),
    placeholderData: keepPreviousData,
  });
  const active = useQuery({
    queryKey: ['admin', 'client-projects', 'active'], enabled: !!editing, staleTime: 60_000,
    queryFn: () => api.get<Paginated<ClientProject>>('admin/client-projects', { status: 'active', per_page: 100 }).then((r) => r.data),
  }).data ?? [];

  const openForm = (m: TeamMember | 'new') => { setErrors({}); setForm(toForm(m === 'new' ? null : m)); setEditing(m); };
  const close = () => { setEditing(null); setForm(null); };
  const done = (message: string) => { qc.invalidateQueries({ queryKey: ['admin', 'team'] }); toast(message); close(); };
  // Photo, card and documents are saved on their own: keep what is being typed in the form.
  const filesChanged = (m: TeamMember) => { setEditing(m); qc.invalidateQueries({ queryKey: ['admin', 'team'] }); };
  const save = useMutation({
    mutationFn: (v: Form) => {
      const body = { ...v, ...Object.fromEntries(TEXT.map((k) => [k, v[k] || null])), user_id: Number(v.user_id) || null };
      return editing && editing !== 'new' ? api.put<Wrapped<TeamMember>>(`admin/team-members/${editing.id}`, body) : api.post<Wrapped<TeamMember>>('admin/team-members', body);
    },
    onSuccess: () => done(t('common.saved')),
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) { setErrors(e.errors); toast(t('validation.fix_errors'), 'error'); } else toast((e as Error).message, 'error');
    },
  });
  const remove = useMutation({ mutationFn: (id: number) => api.del(`admin/team-members/${id}`), onSuccess: () => done(t('common.deleted')), onError: (e) => toast((e as Error).message, 'error') });

  const up = (patch: Partial<Form>) => setForm((x) => (x ? { ...x, ...patch } : x));
  const current = editing && editing !== 'new' ? editing : null;
  // Finished projects stay listed for people who worked on them.
  const projects = [...active, ...(current?.projects ?? []).filter((p) => !active.some((a) => a.id === p.id))];
  const text = (k: (typeof TEXT)[number], props: Record<string, unknown> = {}, extra: { required?: boolean; className?: string; hint?: string } = {}) => form && (
    <Field label={t(`team.fields.${k}`)} error={errors[k]?.[0]} {...extra}><Input value={form[k]} invalid={!!errors[k]} onChange={(e) => up({ [k]: e.target.value })} {...props} /></Field>
  );
  const select = (k: 'department' | 'contract_type' | 'status' | 'pay_period', group: string, options: string[]) => form && (
    <Field label={t(`team.fields.${k}`)}><Select value={form[k]} onChange={(e) => up({ [k]: e.target.value })}>{options.map((o) => <option key={o} value={o}>{label(group, o)}</option>)}</Select></Field>
  );

  return (
    <div>
      <PageHeader title={t('nav.team')} subtitle={t('team.subtitle')}
        actions={manage && <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => openForm('new')}>{t('team.new')}</Button>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('team.search')} className="min-w-[220px] flex-1" />
          <Select className="w-auto" value={f.department} onChange={(e) => set({ department: e.target.value })} aria-label={t('team.fields.department')}>
            <option value="">{t('team.all_departments')}</option>{meta?.team.departments.map((d) => <option key={d} value={d}>{label('team_department', d)}</option>)}
          </Select>
          <Select className="w-auto" value={f.status} onChange={(e) => set({ status: e.target.value })} aria-label={t('common.status')}>
            <option value="">{t('common.all_statuses')}</option>{meta?.team.statuses.map((s) => <option key={s} value={s}>{label('team_status', s)}</option>)}
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows /> : !q.data?.data.length ? (
          <EmptyState icon={<HardHat className="h-5 w-5" />} title={t('team.empty')} description={t('team.empty_text')} />
        ) : (
          <>
            <Table>
              <thead><tr><Th>{t('team.fields.full_name')}</Th><Th className="hidden sm:table-cell">{t('team.fields.department')}</Th><Th className="hidden md:table-cell">{t('team.fields.phone')}</Th><Th className="hidden lg:table-cell">{t('team.fields.projects')}</Th><Th className="hidden xl:table-cell">{t('team.fields.hire_date')}</Th><Th className="hidden text-end md:table-cell">{t('team.fields.pay_amount')}</Th><Th>{t('common.status')}</Th></tr></thead>
              <tbody>
                {q.data.data.map((m) => (
                  <Tr key={m.id} onClick={() => openForm(m)}>
                    <Td><div className="flex items-center gap-3"><MemberPhoto member={m} /><div><p className="font-medium">{m.full_name}</p><p className="text-[11.5px] text-taupe">{m.job_title ?? <span className="font-mono">{m.reference}</span>}</p></div></div></Td>
                    <Td className="hidden sm:table-cell">{label('team_department', m.department)}</Td>
                    <Td className="hidden md:table-cell"><span dir="ltr">{m.phone ?? '—'}</span></Td>
                    <Td className="hidden max-w-[240px] truncate lg:table-cell">{m.projects?.map((p) => p.name).join(', ') || '—'}</Td>
                    <Td className="hidden whitespace-nowrap text-[12.5px] xl:table-cell">{date(m.hire_date, locale)}</Td>
                    <Td className="hidden whitespace-nowrap text-end tabular-nums md:table-cell">{m.pay_amount ? `${money(m.pay_amount, 'MAD', locale)} / ${label('pay_period', m.pay_period)}` : '—'}</Td>
                    <Td><StatusBadge group="team_status" value={m.status} /></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data.meta} onPage={(p) => set({ page: p }, false)} perPage={perPage} onPerPage={(n) => set({ per_page: n })} />
          </>
        )}
      </Card>

      <Drawer open={!!form} onClose={close} title={current ? current.full_name : t('team.new')}
        footer={<>
          {manage && current && <Button variant="ghost" className="me-auto text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('team.delete_title'), message: t('team.delete_text'), danger: true, confirmLabel: t('common.delete') })) remove.mutate(current.id); }}>{t('common.delete')}</Button>}
          <Button onClick={close}>{manage ? t('common.cancel') : t('common.close')}</Button>
          {manage && <Button variant="primary" loading={save.isPending} onClick={() => form && save.mutate(form)}>{t('common.save')}</Button>}
        </>}>
        {form && current && <MemberFiles member={current} manage={manage} onChange={filesChanged} />}
        {form && (
          <fieldset disabled={!manage} className="grid gap-4 sm:grid-cols-2">
            {text('full_name', {}, { required: true })}
            {text('job_title', { placeholder: t('team.job_placeholder') })}
            {select('department', 'team_department', meta?.team.departments ?? [form.department])}
            {select('status', 'team_status', meta?.team.statuses ?? [form.status])}
            <Field label={t('team.fields.phone')} error={errors.phone?.[0]}><PhoneInput value={form.phone} onChange={(phone) => up({ phone })} /></Field>
            {text('email', { type: 'email', dir: 'ltr' })}
            <Field label={t('team.fields.city')} error={errors.city?.[0]}><CityInput value={form.city} onChange={(e) => up({ city: e.target.value })} /></Field>
            {text('emergency_contact')}
            <Field label={t('team.fields.address')} className="sm:col-span-2"><Textarea rows={2} value={form.address} onChange={(e) => up({ address: e.target.value })} /></Field>
            {select('contract_type', 'contract_type', meta?.team.contract_types ?? [form.contract_type])}
            <div className="grid grid-cols-2 gap-2">
              {text('pay_amount', { type: 'number', min: 0, step: '0.01' })}
              {select('pay_period', 'pay_period', meta?.team.pay_periods ?? [form.pay_period])}
            </div>
            {text('hire_date', { type: 'date' })}
            {text('end_date', { type: 'date' })}
            {text('leave_days_per_year', { type: 'number', min: 0, max: 365, step: '0.5' }, { hint: t('team.leave_hint') })}
            {text('national_id', { dir: 'ltr' })}
            {text('cnss_number', { dir: 'ltr' })}
            <Field label={t('team.fields.user_id')} error={errors.user_id?.[0]} hint={t('team.user_hint')} className="sm:col-span-2">
              <Select value={form.user_id} onChange={(e) => up({ user_id: e.target.value })}>
                <option value="">{t('team.no_account')}</option>
                {current?.user && !meta?.users.some((u) => u.id === current.user!.id) && <option value={current.user.id}>{current.user.name}</option>}
                {meta?.users.map((u) => <option key={u.id} value={u.id}>{u.name} — {label('role', u.role)}</option>)}
              </Select>
            </Field>
            <Field label={t('team.fields.projects')} className="sm:col-span-2">
              {!projects.length ? <p className="text-[13px] text-taupe">{t('projects_erp.empty')}</p> : (
                <div className="grid max-h-48 gap-2 overflow-y-auto rounded-md border border-line p-3 sm:grid-cols-2 dark:border-night-3">
                  {projects.map((p) => <Checkbox key={p.id} disabled={!manage} label={p.name} checked={form.project_ids.includes(p.id)} onChange={(v) => up({ project_ids: v ? [...form.project_ids, p.id] : form.project_ids.filter((x) => x !== p.id) })} />)}
                </div>
              )}
            </Field>
            <Field label={t('team.fields.notes')} className="sm:col-span-2"><Textarea rows={3} value={form.notes} onChange={(e) => up({ notes: e.target.value })} /></Field>
          </fieldset>
        )}
      </Drawer>
    </div>
  );
}
