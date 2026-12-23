import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { isLocale } from '@/lib/locales';
import { ME_KEY } from '../core/auth';
import { useT } from '../core/i18n';
import { useAdminLocale } from '../core/locale';
import { Button, Field, Input } from '../components/ui';
import { AUTH_LINK, AuthShell, Notice, useAuthError } from '../components/AuthShell';

/** Opened from an invitation or a "forgot password" e-mail. The link's details are after the #, which browsers never send to servers. */
export default function ResetPassword() {
  const { t } = useT();
  const { hash } = useLocation();
  const link = useMemo(() => new URLSearchParams(hash.slice(1)), [hash]);
  const email = link.get('email') ?? '';
  const token = link.get('token') ?? '';
  const invitation = link.has('invitation');
  const { setLocale } = useAdminLocale();
  const qc = useQueryClient();
  const describe = useAuthError();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const lang = link.get('lang');
    if (isLocale(lang)) setLocale(lang);
  }, [link, setLocale]);

  const schema = z.object({
    password: z.string().min(10, t('validation.password_rules')).regex(/[A-Za-z]/, t('validation.password_rules')).regex(/\d/, t('validation.password_rules')),
    password_confirmation: z.string(),
  }).refine((v) => v.password === v.password_confirmation, { path: ['password_confirmation'], message: t('validation.password_match') });
  const { register, handleSubmit, setError: setFieldError, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await api.post('auth/reset-password', { ...v, email, token, invitation });
      // If this browser was signed in to the same account, that session has just ended.
      qc.removeQueries({ queryKey: ME_KEY });
      setDone(true);
    } catch (e) {
      const field = e instanceof ApiError ? e.field('password') : undefined;
      if (field) setFieldError('password', { message: field });
      else setError(describe(e));
    }
  });

  const incomplete = !email || !token;
  return (
    <AuthShell title={t(invitation ? 'auth.invite_title' : 'auth.reset_title')} subtitle={invitation && !done && !incomplete ? t('auth.invite_text') : undefined}>
      {incomplete ? (
        <Notice tone="error" className="mt-6">{t('auth.link_incomplete')}</Notice>
      ) : done ? (
        <Notice tone="success" className="mt-6">{t('auth.reset_done')}</Notice>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          {error && <Notice tone="error" className="mt-6">{error}</Notice>}
          <div className="mt-7 space-y-4">
            <Field label={t('auth.email')} htmlFor="email"><Input id="email" type="email" autoComplete="username" dir="ltr" value={email} readOnly /></Field>
            <Field label={t('users.new_password')} hint={t('users.password_hint')} error={formState.errors.password?.message} htmlFor="password">
              <Input id="password" type="password" autoComplete="new-password" dir="ltr" {...register('password')} invalid={!!formState.errors.password} />
            </Field>
            <Field label={t('profile.confirm_password')} error={formState.errors.password_confirmation?.message} htmlFor="password-confirmation">
              <Input id="password-confirmation" type="password" autoComplete="new-password" dir="ltr" {...register('password_confirmation')} invalid={!!formState.errors.password_confirmation} />
            </Field>
          </div>
          <Button type="submit" variant="primary" className="mt-7 w-full" loading={formState.isSubmitting}>{t('auth.reset_submit')}</Button>
        </form>
      )}
      <p className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
        <Link to="/admin/login" className={AUTH_LINK}>{t(done ? 'auth.submit' : 'auth.back_to_login')}</Link>
        {!done && (incomplete || error) && <Link to="/admin/forgot-password" className={AUTH_LINK}>{t('auth.new_link')}</Link>}
      </p>
    </AuthShell>
  );
}
