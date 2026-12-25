import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, Plus, ShieldCheck, Trash2, UserCog } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META } from '@/lib/locales';
import type { AuthUser, Paginated, Role, Wrapped } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAdminLocale } from '../../core/locale';
import { useAuth } from '../../core/auth';
import { useMeta } from '../../core/meta';
import { dateTime, relativeTime } from '../../core/format';
import { useDebounced, useUrlFilters } from '../../core/utils';
import { RoleAbilities } from '../../components/RoleAbilities';
import { Badge, Button, Card, Checkbox, Drawer, EmptyState, ErrorState, Field, Input, PasswordInput, PageHeader, Pagination, SearchInput, Select, SkeletonRows, Table, Td, Th, Tr, useConfirm, useToast } from '../../components/ui';

type UserRow = AuthUser & { is_active: boolean; created_at: string };
/** A personal link that lets someone choose their own password. */
interface AccessLink { url: string; expires_at: string; emailed: boolean }
const ROLES: Role[] = ['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor'];
const ROLE_TONE: Record<Role, 'dark' | 'taupe' | 'sage' | 'sand' | 'info'> = { admin: 'dark', manager: 'taupe', sales: 'sage', marketing: 'info', accountant: 'sand', hr: 'sage', editor: 'info' };

export default function Users() {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { locale } = useAdminLocale();
  const { user: me } = useAuth();
  const { values: f, set, page } = useUrlFilters(['search', 'role'] as const);
  const [search, setSearch] = useState(f.search);
  const debounced = useDebounced(search, 350);
  useEffect(() => { if (debounced !== f.search) set({ search: debounced }); }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps
  const [editing, setEditing] = useState<Partial<UserRow> | null>(null);
  const q = useQuery({ queryKey: ['admin', 'users', f, page], queryFn: () => api.get<Paginated<UserRow>>('admin/users', { ...f, page }), placeholderData: keepPreviousData });
  const rows = q.data?.data ?? [];

  return (
    <div>
      <PageHeader title={t('nav.users')} subtitle={t('users.subtitle')} actions={<Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={() => setEditing({ role: 'sales', locale: 'fr', is_active: true })}>{t('users.new')}</Button>} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-line p-3 dark:border-night-3">
          <SearchInput value={search} onChange={setSearch} placeholder={t('users.search')} className="min-w-[220px] flex-1" />
          <Select className="w-auto" value={f.role} onChange={(e) => set({ role: e.target.value })} aria-label={t('users.role')}>
            <option value="">{t('users.all_roles')}</option>
            {ROLES.map((r) => <option key={r} value={r}>{enumLabel('role', r)}</option>)}
          </Select>
        </div>
        {q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : q.isLoading ? <SkeletonRows cols={5} /> : !rows.length ? <EmptyState icon={<UserCog className="h-5 w-5" />} title={t('users.empty')} /> : (
          <>
            <Table>
              <thead><tr><Th>{t('users.name')}</Th><Th>{t('users.role')}</Th><Th className="hidden md:table-cell">{t('users.language')}</Th><Th className="hidden lg:table-cell">{t('users.last_login')}</Th><Th>{t('users.status')}</Th></tr></thead>
              <tbody>
                {rows.map((u) => (
                  <Tr key={u.id} onClick={() => setEditing(u)}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sand text-[11.5px] font-semibold text-charcoal dark:bg-night-3 dark:text-ivory/80">{u.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase()}</span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{u.name}{u.id === me?.id && <span className="ms-1.5 text-[11px] text-taupe">({t('users.you')})</span>}</p>
                          <p className="truncate text-[11.5px] text-taupe" dir="ltr">{u.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td><Badge tone={ROLE_TONE[u.role]}>{enumLabel('role', u.role)}</Badge>{u.job_title && <span className="ms-2 hidden text-[12px] text-taupe xl:inline">{u.job_title}</span>}</Td>
                    <Td className="hidden md:table-cell">{LOCALE_META[u.locale]?.label}</Td>
                    <Td className="hidden text-[12.5px] lg:table-cell" >{u.last_login_at ? <span title={dateTime(u.last_login_at, locale)}>{relativeTime(u.last_login_at, locale)}</span> : <span className="text-taupe">{t('users.never_signed_in')}</span>}</Td>
                    <Td>{u.is_active ? <Badge tone="success">{t('users.active')}</Badge> : <Badge tone="neutral">{t('users.inactive')}</Badge>}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <Pagination meta={q.data!.meta} onPage={(p) => set({ page: p }, false)} />
          </>
        )}
      </Card>
      {editing && <UserDrawer initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function UserDrawer({ initial, onClose }: { initial: Partial<UserRow>; onClose: () => void }) {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { user: me } = useAuth();
  const meta = useMeta().data;
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const creating = !initial.id;
  const [invite, setInvite] = useState(true);
  const [issued, setIssued] = useState<{ link: AccessLink; name: string; email: string } | null>(null);
  const schema = z.object({
    name: z.string().trim().min(2, t('validation.required')).max(120),
    email: z.string().trim().email(t('validation.email')),
    role: z.enum(ROLES as [Role, ...Role[]]),
    phone: z.string().max(40).optional().or(z.literal('')),
    job_title: z.string().max(120).optional().or(z.literal('')),
    locale: z.enum(LOCALES),
    is_active: z.boolean(),
    notify_new_leads: z.boolean(),
    password: creating && !invite
      ? z.string().min(10, t('validation.password_rules')).regex(/[A-Za-z]/, t('validation.password_rules')).regex(/\d/, t('validation.password_rules'))
      : z.string().refine((v) => !v || (v.length >= 10 && /[A-Za-z]/.test(v) && /\d/.test(v)), t('validation.password_rules')).optional(),
  });
  type Form = z.infer<typeof schema>;
  const { register, handleSubmit, setError, watch, setValue, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial.name ?? '', email: initial.email ?? '', role: (initial.role ?? 'sales') as Role, phone: initial.phone ?? '', job_title: initial.job_title ?? '',
      locale: initial.locale ?? 'fr', is_active: initial.is_active ?? true, notify_new_leads: initial.notify_new_leads ?? true, password: '',
    },
  });
  const save = useMutation({
    mutationFn: (v: Form) => {
      const body: Record<string, unknown> = { ...v, phone: v.phone || null, job_title: v.job_title || null };
      if (!v.password || (creating && invite)) delete body.password;
      return creating ? api.post<{ access_link?: AccessLink | null }>('admin/users', body) : api.put<{ access_link?: AccessLink | null }>(`admin/users/${initial.id}`, body);
    },
    onSuccess: (res, v) => {
      qc.invalidateQueries({ queryKey: ['admin', 'users'] });
      qc.invalidateQueries({ queryKey: ['admin', 'meta'] });
      if (res.access_link) return setIssued({ link: res.access_link, name: v.name, email: v.email });
      toast(t('common.saved'));
      onClose();
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) for (const [k, m] of Object.entries(e.errors)) setError(k as keyof Form, { message: m[0] });
      toast((e as Error).message, 'error');
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`admin/users/${initial.id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin', 'users'] }); toast(t('common.deleted')); onClose(); },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const sendLink = useMutation({
    mutationFn: () => api.post<Wrapped<AccessLink>>(`admin/users/${initial.id}/access-link`),
    onSuccess: (res) => setIssued({ link: res.data, name: initial.name!, email: initial.email! }),
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const role = watch('role');
  const isSelf = initial.id === me?.id;

  if (issued) return <AccessLinkDrawer {...issued} onClose={onClose} />;

  return (
    <Drawer open onClose={onClose} title={creating ? t('users.new') : initial.name}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {!creating && !isSelf ? <Button variant="ghost" className="text-[#9b3d33]" icon={<Trash2 className="h-4 w-4" />} onClick={async () => { if (await confirm({ title: t('users.delete_title'), message: t('users.delete_text', { name: initial.name }), danger: true, confirmLabel: t('common.delete') })) remove.mutate(); }}>{t('common.delete')}</Button> : <span />}
          <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" loading={save.isPending} onClick={handleSubmit((v) => save.mutate(v))}>{t('common.save')}</Button></div>
        </div>
      }>
      <form className="space-y-4" onSubmit={handleSubmit((v) => save.mutate(v))} noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('users.name')} required error={errors.name?.message} htmlFor="u-name"><Input id="u-name" autoComplete="off" {...register('name')} invalid={!!errors.name} /></Field>
          <Field label={t('users.email')} required error={errors.email?.message} htmlFor="u-email"><Input id="u-email" type="email" dir="ltr" autoComplete="off" {...register('email')} invalid={!!errors.email} /></Field>
          <Field label={t('users.phone')} error={errors.phone?.message} htmlFor="u-phone"><Input id="u-phone" dir="ltr" {...register('phone')} /></Field>
          <Field label={t('users.job_title')} htmlFor="u-job"><Input id="u-job" {...register('job_title')} /></Field>
          <Field label={t('users.role')} required error={errors.role?.message} hint={isSelf ? t('users.self_role_hint') : undefined} htmlFor="u-role">
            <Select id="u-role" {...register('role')} disabled={isSelf}>{ROLES.map((r) => <option key={r} value={r}>{enumLabel('role', r)}</option>)}</Select>
          </Field>
          <Field label={t('users.language')} htmlFor="u-locale"><Select id="u-locale" {...register('locale')}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
        </div>
        {creating && (
          <fieldset className="space-y-2">
            <legend className="mb-1.5 text-[12.5px] font-medium">{t('users.access')}</legend>
            {([[true, 'users.access_invite'], [false, 'users.access_password']] as const).map(([value, label]) => (
              <label key={label} className="flex cursor-pointer items-start gap-2 text-[13px]">
                <input type="radio" name="access" className="mt-0.5 h-4 w-4 shrink-0 accent-taupe dark:accent-sage" checked={invite === value} onChange={() => setInvite(value)} />
                {t(label)}
              </label>
            ))}
          </fieldset>
        )}
        {!(creating && invite) && (
          <Field label={creating ? t('users.password') : t('users.new_password')} required={creating} hint={creating ? t('users.password_hint') : t('users.password_keep')} error={errors.password?.message} htmlFor="u-pass">
            <PasswordInput id="u-pass" autoComplete="new-password" {...register('password')} invalid={!!errors.password} />
          </Field>
        )}
        {!creating && !isSelf && initial.is_active && (
          <div>
            <Button variant="secondary" icon={<KeyRound className="h-4 w-4" />} loading={sendLink.isPending} onClick={() => sendLink.mutate()}>{t('users.send_link')}</Button>
            <p className="mt-1.5 text-[12px] text-taupe dark:text-ivory/60">{t('users.send_link_help')}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-5">
          <Checkbox label={t('users.active')} checked={watch('is_active')} disabled={isSelf} onChange={(v) => setValue('is_active', v)} />
          <Checkbox label={t('users.notify_new_leads')} checked={watch('notify_new_leads')} onChange={(v) => setValue('notify_new_leads', v)} />
        </div>
        <div className="rounded-md border border-line bg-ivory/60 p-3 dark:border-night-3 dark:bg-night/40">
          <p className="mb-2 inline-flex items-center gap-1.5 text-[12.5px] font-semibold"><ShieldCheck className="h-4 w-4 text-sage" />{t('users.role_abilities', { role: enumLabel('role', role) })}</p>
          <p className="text-[12px] leading-relaxed text-taupe dark:text-ivory/60">{t(`users.role_help.${role}`)}</p>
          {meta && <RoleAbilities className="mt-3" granted={meta.role_abilities[role]} />}
        </div>
      </form>
    </Drawer>
  );
}

/** Shown once: the server keeps only a hash of the link. */
function AccessLinkDrawer({ link, name, email, onClose }: { link: AccessLink; name: string; email: string; onClose: () => void }) {
  const { t } = useT();
  const { locale } = useAdminLocale();
  const toast = useToast();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      toast(t('users.link_copied'));
    } catch {
      document.querySelector<HTMLInputElement>('#u-link')?.select();
    }
  };
  return (
    <Drawer open onClose={onClose} title={t('users.link_title', { name })} footer={<div className="flex w-full justify-end"><Button variant="primary" onClick={onClose}>{t('common.done')}</Button></div>}>
      <div className="space-y-4 text-[13px] leading-relaxed">
        <p>{link.emailed ? t('users.link_emailed', { email }) : t('users.link_not_emailed')}</p>
        <Input id="u-link" readOnly dir="ltr" value={link.url} aria-label={t('users.link_title', { name })} onFocus={(e) => e.currentTarget.select()} />
        <Button variant="secondary" icon={<Copy className="h-4 w-4" />} onClick={copy}>{t('users.copy_link')}</Button>
        <p className="text-[12px] text-taupe dark:text-ivory/60">{t('users.link_expires', { date: dateTime(link.expires_at, locale) })}</p>
      </div>
    </Drawer>
  );
}
