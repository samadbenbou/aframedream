import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { ApiError } from '@/lib/api';
import { useAuth } from '../core/auth';
import { useT } from '../core/i18n';
import { Button, Checkbox, Field, Input } from '../components/ui';
import { LanguageMenu, ThemeMenu } from '../components/HeaderMenus';

export default function Login() {
  const { t } = useT();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/admin';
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
      if (e instanceof ApiError && e.status === 429) setError(t('auth.too_many'));
      else if (e instanceof ApiError && (e.status === 422 || e.status === 401)) setError(e.field('email') ?? t('auth.invalid'));
      else if (e instanceof ApiError && e.status === 403) setError(e.message || t('auth.disabled'));
      else setError(t('errors.generic_text'));
    }
  });

  return (
    <div className="grid min-h-screen bg-ivory lg:grid-cols-[1.05fr_1fr] dark:bg-night">
      <div className="relative hidden overflow-hidden bg-charcoal lg:block">
        <svg className="absolute inset-0 h-full w-full opacity-[0.16]" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <g fill="none" stroke="#F7F5F0" strokeWidth="1">
            {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M${400 - i * 70} ${820} L400 ${140 + i * 18} L${400 + i * 70} 820`} />)}
            <path d="M0 820 H800" />
          </g>
        </svg>
        <div className="relative flex h-full flex-col justify-between p-14 text-ivory">
          <Logo variant="white" className="h-12 self-start" />
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-sage">{t('auth.side_eyebrow')}</p>
            <p className="mt-4 max-w-md text-[30px] font-semibold leading-tight">{t('auth.side_title')}</p>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ivory/70">{t('auth.side_text')}</p>
          </div>
          <p className="text-[12px] text-ivory/45">© {new Date().getFullYear()} A-FRAME DREAM · Gueliz, Marrakech</p>
        </div>
      </div>
      <div className="flex flex-col">
        <div className="flex justify-end gap-1 p-4"><LanguageMenu /><ThemeMenu /></div>
        <div className="flex flex-1 items-center justify-center px-6 pb-16">
          <form onSubmit={onSubmit} noValidate className="w-full max-w-sm">
            <div className="mb-10 lg:hidden"><span className="dark:hidden"><Logo /></span><span className="hidden dark:block"><Logo variant="white" /></span></div>
            <h1 className="text-[24px] font-semibold text-charcoal dark:text-ivory">{t('auth.title')}</h1>
            <p className="mt-1.5 text-[13.5px] text-taupe dark:text-ivory/55">{t('auth.subtitle')}</p>
            {error && <div role="alert" className="mt-6 rounded-md border border-[#e8c1bb] bg-[#f5e1de] px-3.5 py-2.5 text-[13px] text-[#8a352c] dark:border-[#8a352c]/50 dark:bg-[#8a352c]/25 dark:text-[#eba79d]">{error}</div>}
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
            <p className="mt-6 text-[12px] leading-relaxed text-taupe dark:text-ivory/45">{t('auth.help')}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
