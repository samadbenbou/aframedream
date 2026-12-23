import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { useAuth } from '../core/auth';
import { useT } from '../core/i18n';
import { Button, Checkbox, Field, Input } from '../components/ui';
import { AUTH_LINK, AuthShell, Notice, useAuthError } from '../components/AuthShell';

export default function Login() {
  const { t } = useT();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/admin';
  const describe = useAuthError();
  const [error, setError] = useState<string | null>(null);
  const [remember, setRemember] = useState(true);
  const schema = z.object({
    email: z.string().trim().email(t('validation.email')),
    password: z.string().min(1, t('validation.required')),
  });
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  if (user) return <Navigate to={from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin'} replace />;

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      await login(v.email, v.password, remember);
      navigate(from.startsWith('/admin') && from !== '/admin/login' ? from : '/admin', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.fromApi && (e.status === 422 || e.status === 401)) setError(e.field('email') ?? t('auth.invalid'));
      else if (e instanceof ApiError && e.fromApi && e.status === 403) setError(e.message || t('auth.disabled'));
      else setError(describe(e));
    }
  });

  return (
    <AuthShell title={t('auth.title')} subtitle={t('auth.subtitle')}>
      <form onSubmit={onSubmit} noValidate>
        {error && <Notice tone="error" className="mt-6">{error}</Notice>}
        <div className="mt-7 space-y-4">
          <Field label={t('auth.email')} error={formState.errors.email?.message} htmlFor="email">
            <Input id="email" type="email" autoComplete="username" dir="ltr" {...register('email')} invalid={!!formState.errors.email} />
          </Field>
          <Field label={t('auth.password')} error={formState.errors.password?.message} htmlFor="password">
            <Input id="password" type="password" autoComplete="current-password" dir="ltr" {...register('password')} invalid={!!formState.errors.password} />
          </Field>
          <Checkbox label={t('auth.remember')} checked={remember} onChange={setRemember} />
        </div>
        <Button type="submit" variant="primary" className="mt-7 w-full" loading={formState.isSubmitting} icon={<Lock className="h-4 w-4" />}>{t('auth.submit')}</Button>
        <p className="mt-6 text-[13px]"><Link to="/admin/forgot-password" className={AUTH_LINK}>{t('auth.forgot')}</Link></p>
      </form>
    </AuthShell>
  );
}
