import { useId, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { isPhone } from '@/lib/phone';
import type { Wrapped } from '@/lib/types';
import { usePath, useSite } from '../context';
import { whatsappLink } from '../utils';
import { Honeypot, PhoneField, SelectField, TextAreaField, TextField } from './Field';
import { ConsentField } from './Consent';
import { SuccessPanel } from './Success';
import { CopyLinkButton } from '../components/CopyLinkButton';
import { Link } from 'react-router';

const CATEGORIES = ['question', 'defect', 'maintenance', 'billing', 'other'] as const;

/** Opens a support ticket. The client then follows it on a page of their own, whose address is shown once it is sent. */
export function SupportForm() {
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const path = usePath();
  const uid = useId();
  const [result, setResult] = useState<{ reference: string; token: string | null } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const schema = useMemo(() => {
    const req = t('forms.errors.required');
    return z.object({
      full_name: z.string().trim().min(2, req).max(120),
      email: z.string().trim().min(1, req).email(t('forms.errors.email')).max(190),
      phone: z.string().trim().refine((v) => v === '' || isPhone(v), t('forms.errors.phone')),
      category: z.enum(CATEGORIES),
      subject: z.string().trim().min(3, req).max(190),
      message: z.string().trim().min(10, t('forms.errors.messageShort')).max(5000),
      consent: z.boolean().refine((v) => v === true, t('forms.errors.consent')),
      website: z.string().optional(),
    });
  }, [t]);
  type Values = z.infer<typeof schema>;
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: '', email: '', phone: '', category: 'question', subject: '', message: '', consent: false, website: '' },
  });
  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    setFailedMessage(null);
    try {
      const res = await api.post<Wrapped<{ reference: string; token: string | null }>>('support/tickets', { ...v, phone: v.phone || undefined, privacy_version: site.forms.privacy_version }, locale);
      setResult(res.data);
    } catch (e) {
      const fields = e instanceof ApiError && e.status === 422 ? Object.entries(e.errors).filter(([f]) => f in schema.shape) : [];
      fields.forEach(([f, messages]) => setError(f as keyof Values, { message: messages[0] }));
      if (fields.length) return;
      if (e instanceof ApiError && e.status === 429) { setFormError(t('forms.errors.tooMany')); return; }
      setFormError(t('forms.errors.generic'));
      setFailedMessage([t('support.title'), v.subject, v.full_name, v.email, v.phone, v.message].filter(Boolean).join('\n'));
    }
  });

  if (result) {
    const page = result.token ? path('support', result.token) : null;
    return (
      <SuccessPanel title={t('support.sent')} body={t(page ? 'support.sentBody' : 'forms.success.body')} reference={result.reference} referenceLabel={t('forms.reference')}>
        {page && <><Link to={page} className="btn-primary">{t('support.openTicket')}</Link><CopyLinkButton path={page} /></>}
      </SuccessPanel>
    );
  }
  const id = (n: string) => `${uid}-${n}`;
  return (
    <form onSubmit={onSubmit} noValidate className="relative">
      <Honeypot {...register('website')} />
      <div className="grid gap-7 sm:grid-cols-2 sm:gap-x-8">
        <TextField id={id('name')} label={t('forms.fullName')} autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
        <TextField id={id('email')} type="email" label={t('forms.email')} autoComplete="email" dir="ltr" error={errors.email?.message} {...register('email')} />
        <Controller name="phone" control={control} render={({ field }) => (
          <PhoneField id={id('phone')} label={t('forms.phone')} optional={t('forms.optional')} error={errors.phone?.message} {...field} />
        )} />
        <SelectField id={id('category')} label={t('support.category')} error={errors.category?.message} {...register('category')}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{t(`support.categories.${c}`)}</option>)}
        </SelectField>
        <TextField id={id('subject')} label={t('support.subject')} className="sm:col-span-2" error={errors.subject?.message} {...register('subject')} />
        <TextAreaField id={id('message')} label={t('forms.message')} className="sm:col-span-2" placeholder={t('support.messagePlaceholder')} error={errors.message?.message} {...register('message')} />
      </div>
      <div className="mt-8"><ConsentField id={id('consent')} error={errors.consent?.message} {...register('consent')} /></div>
      {formError && <p className="mt-6 border-s-2 border-[#ffb4a2] ps-3 text-[15px] text-[#ffb4a2]" role="alert">{formError}</p>}
      {failedMessage && <a href={whatsappLink(site.contact.whatsapp, failedMessage)} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4">{t('forms.sendWhatsApp')}</a>}
      <button type="submit" disabled={isSubmitting} className="btn-primary mt-9 w-full sm:w-auto">
        {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {isSubmitting ? t('forms.sending') : t('support.submit')}
        {!isSubmitting && <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />}
      </button>
    </form>
  );
}
