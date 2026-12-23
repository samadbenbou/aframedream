import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '@/lib/api';
import { useT } from '../core/i18n';
import { Button, Field, Input } from '../components/ui';
import { AUTH_LINK, AuthShell, Notice, useAuthError } from '../components/AuthShell';

export default function ForgotPassword() {
  const { t } = useT();
  const describe = useAuthError();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const schema = z.object({ email: z.string().trim().email(t('validation.email')) });
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (v) => {
    setError(null);
    try {
      const res = await api.post<{ data: { message: string } }>('auth/forgot-password', v);
      setSent(res.data.message);
    } catch (e) {
      setError(describe(e));
    }
  });

  return (
    <AuthShell title={t('auth.forgot_title')} subtitle={sent ? undefined : t('auth.forgot_text')}>
      {sent ? (
        <>
          <Notice tone="success" className="mt-6">{sent}</Notice>
          <p className="mt-4 text-[12.5px] leading-relaxed text-taupe dark:text-ivory/55">{t('auth.forgot_hint')}</p>
        </>
      ) : (
        <form onSubmit={onSubmit} noValidate>
          {error && <Notice tone="error" className="mt-6">{error}</Notice>}
          <Field className="mt-7" label={t('auth.email')} error={formState.errors.email?.message} htmlFor="email">
            <Input id="email" type="email" autoComplete="username" dir="ltr" {...register('email')} invalid={!!formState.errors.email} />
          </Field>
          <Button type="submit" variant="primary" className="mt-7 w-full" loading={formState.isSubmitting}>{t('auth.forgot_submit')}</Button>
        </form>
      )}
      <p className="mt-6 text-[13px]"><Link to="/admin/login" className={AUTH_LINK}>{t('auth.back_to_login')}</Link></p>
    </AuthShell>
  );
}
