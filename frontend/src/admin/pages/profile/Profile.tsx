import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { KeyRound, Save } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/locales';
import type { AuthUser } from '@/lib/types';
import { useT, useEnumLabel } from '../../core/i18n';
import { useAuth } from '../../core/auth';
import { useAdminLocale } from '../../core/locale';
import { RoleAbilities } from '../../components/RoleAbilities';
import { useTheme, type ThemePref } from '../../core/theme';
import { dateTime } from '../../core/format';
import { MyPhoto } from './MyPhoto';
import { ThisDevice } from './ThisDevice';
import { Button, Card, CardHeader, Checkbox, Dl, Field, Input, PasswordInput, PageHeader, PhoneInput, Select, useToast } from '../../components/ui';

export default function Profile() {
  const { t } = useT();
  const enumLabel = useEnumLabel();
  const { user, setUser } = useAuth();
  const { locale, setLocale } = useAdminLocale();
  const { setTheme } = useTheme();
  const toast = useToast();

  const schema = z.object({
    name: z.string().trim().min(2, t('validation.required')).max(120),
    phone: z.string().max(40).optional().or(z.literal('')),
    job_title: z.string().max(120).optional().or(z.literal('')),
    locale: z.enum(LOCALES),
    theme: z.enum(['light', 'dark', 'system']),
    notify_new_leads: z.boolean(),
  });
  type Form = z.infer<typeof schema>;
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    values: user ? { name: user.name, phone: user.phone ?? '', job_title: user.job_title ?? '', locale: user.locale, theme: user.theme, notify_new_leads: user.notify_new_leads } : undefined,
  });
  const save = useMutation({
    mutationFn: (v: Form) => api.put<{ data: AuthUser }>('auth/me', { ...v, phone: v.phone || null, job_title: v.job_title || null }),
    onSuccess: (res) => {
      setUser(res.data);
      if (res.data.locale !== locale) setLocale(res.data.locale as Locale);
      setTheme(res.data.theme as ThemePref);
      toast(t('profile.saved'));
    },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) for (const [k, m] of Object.entries(e.errors)) form.setError(k as keyof Form, { message: m[0] });
      toast((e as Error).message, 'error');
    },
  });

  const pwSchema = z.object({
    current_password: z.string().min(1, t('validation.required')),
    password: z.string().min(10, t('validation.password_rules')).regex(/[A-Za-z]/, t('validation.password_rules')).regex(/\d/, t('validation.password_rules')),
    password_confirmation: z.string(),
  }).refine((v) => v.password === v.password_confirmation, { path: ['password_confirmation'], message: t('validation.password_match') });
  type Pw = z.infer<typeof pwSchema>;
  const pw = useForm<Pw>({ resolver: zodResolver(pwSchema), defaultValues: { current_password: '', password: '', password_confirmation: '' } });
  const changePw = useMutation({
    mutationFn: (v: Pw) => api.put('auth/password', v),
    onSuccess: () => { pw.reset(); toast(t('profile.password_updated')); },
    onError: (e) => {
      if (e instanceof ApiError && e.status === 422) for (const [k, m] of Object.entries(e.errors)) pw.setError(k as keyof Pw, { message: m[0] });
      else toast((e as Error).message, 'error');
    },
  });

  if (!user) return null;
  const err = form.formState.errors;
  const perr = pw.formState.errors;
  return (
    <div>
      <PageHeader title={t('nav.profile')} subtitle={t('profile.subtitle')} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader title={t('profile.details')} />
          <MyPhoto />
          <form className="space-y-4" onSubmit={form.handleSubmit((v) => save.mutate(v))} noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('users.name')} required error={err.name?.message} htmlFor="p-name"><Input id="p-name" autoComplete="name" {...form.register('name')} invalid={!!err.name} /></Field>
              <Field label={t('users.email')} hint={t('profile.email_hint')} htmlFor="p-email"><Input id="p-email" dir="ltr" value={user.email} disabled readOnly /></Field>
              <Field label={t('users.phone')} error={err.phone?.message} htmlFor="p-phone"><PhoneInput id="p-phone" autoComplete="tel" value={form.watch('phone') ?? ''} onChange={(v) => form.setValue('phone', v, { shouldDirty: true })} /></Field>
              <Field label={t('users.job_title')} htmlFor="p-job"><Input id="p-job" {...form.register('job_title')} /></Field>
              <Field label={t('users.language')} htmlFor="p-locale"><Select id="p-locale" {...form.register('locale')}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}</Select></Field>
              <Field label={t('header.theme')} htmlFor="p-theme">
                <Select id="p-theme" {...form.register('theme')}>{(['light', 'dark', 'system'] as const).map((th) => <option key={th} value={th}>{t(`header.themes.${th}`)}</option>)}</Select>
              </Field>
            </div>
            <Checkbox label={t('users.notify_new_leads')} checked={form.watch('notify_new_leads') ?? false} onChange={(v) => form.setValue('notify_new_leads', v, { shouldDirty: true })} />
            <div className="flex justify-end"><Button type="submit" variant="primary" icon={<Save className="h-4 w-4" />} loading={save.isPending}>{t('common.save')}</Button></div>
          </form>
        </Card>
        <div className="space-y-5">
          <ThisDevice />
          <Card>
            <CardHeader title={t('profile.account')} />
            <Dl items={[[t('users.role'), enumLabel('role', user.role)], [t('users.last_login'), dateTime(user.last_login_at, locale)]]} />
            <p className="mb-2 mt-4 text-[12.5px] font-semibold">{t('profile.abilities')}</p>
            <RoleAbilities granted={user.abilities} />
          </Card>
          <Card>
            <CardHeader title={t('profile.password')} subtitle={t('users.password_hint')} />
            <form className="space-y-3" onSubmit={pw.handleSubmit((v) => changePw.mutate(v))} noValidate>
              <Field label={t('profile.current_password')} error={perr.current_password?.message} htmlFor="pw-cur"><PasswordInput id="pw-cur" autoComplete="current-password" {...pw.register('current_password')} invalid={!!perr.current_password} /></Field>
              <Field label={t('users.new_password')} error={perr.password?.message} htmlFor="pw-new"><PasswordInput id="pw-new" autoComplete="new-password" {...pw.register('password')} invalid={!!perr.password} /></Field>
              <Field label={t('profile.confirm_password')} error={perr.password_confirmation?.message} htmlFor="pw-conf"><PasswordInput id="pw-conf" autoComplete="new-password" {...pw.register('password_confirmation')} invalid={!!perr.password_confirmation} /></Field>
              <Button type="submit" variant="secondary" icon={<KeyRound className="h-4 w-4" />} loading={changePw.isPending}>{t('profile.change_password')}</Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
