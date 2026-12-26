import { useId, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { countryOptions } from '@/lib/countries';
import { isPhone } from '@/lib/phone';
import type { LeadPayload, LeadSource, Wrapped } from '@/lib/types';
import { useSite } from '../context';
import { getCode, getUtm, whatsappLink } from '../utils';
import { CityField, Honeypot, PhoneField, SelectField, TextAreaField, TextField } from './Field';
import { ConsentField } from './Consent';
import { SuccessPanel } from './Success';
import { ContactActions } from '../components/ContactActions';

export type LeadVariant = 'contact' | 'quote' | 'meeting' | 'investment';

const SOURCE: Record<LeadVariant, LeadSource> = {
  contact: 'contact_form', quote: 'quote_request', meeting: 'meeting_request', investment: 'investment_contact',
};

/**
 * Lead capture form used for contact, quote request, meeting booking and investment discussion.
 * Every submission creates a CRM lead (POST /api/v1/leads).
 */
export function LeadForm({ variant = 'contact', defaultServiceId, defaultLocation, defaultMessage, compact = false, onSuccess }: {
  variant?: LeadVariant; defaultServiceId?: number | null; defaultLocation?: string; defaultMessage?: string; compact?: boolean; onSuccess?: (ref: string) => void;
}) {
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const uid = useId();
  const [result, setResult] = useState<{ reference: string; message: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const needsPhone = variant !== 'contact';
  const isInvestor = variant === 'investment';
  const isMeeting = variant === 'meeting';
  const budgets = isInvestor || isMeeting ? site.forms.budget_options : site.forms.contact_budget_options;
  const countries = useMemo(() => countryOptions(locale), [locale]);

  const schema = useMemo(() => {
    const req = t('forms.errors.required');
    return z.object({
      full_name: z.string().trim().min(2, req).max(120),
      email: z.string().trim().min(1, req).email(t('forms.errors.email')).max(190),
      phone: needsPhone
        ? z.string().trim().min(1, req).refine(isPhone, t('forms.errors.phone'))
        : z.string().trim().refine((v) => v === '' || isPhone(v), t('forms.errors.phone')),
      country: isInvestor ? z.string().min(1, req) : z.string().optional(),
      service_id: variant === 'quote' ? z.string().min(1, req) : z.string().optional(),
      project_location: z.string().max(190).optional(),
      budget_range: z.string().optional(),
      investment_interest: z.string().optional(),
      preferred_date: isMeeting ? z.string().min(1, req) : z.string().optional(),
      preferred_time: isMeeting ? z.string().min(1, req) : z.string().optional(),
      message: variant === 'quote' || variant === 'contact' ? z.string().trim().min(10, t('forms.errors.messageShort')).max(5000) : z.string().max(5000).optional(),
      consent: z.boolean().refine((v) => v === true, t('forms.errors.consent')),
      code: z.string().max(40).optional(),
      website: z.string().optional(),
    });
  }, [t, needsPhone, isInvestor, isMeeting, variant]);
  type Values = z.infer<typeof schema>;

  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: '', email: '', phone: '', country: isInvestor ? '' : undefined, service_id: defaultServiceId ? String(defaultServiceId) : '',
      project_location: defaultLocation ?? '', budget_range: '', investment_interest: '', preferred_date: '', preferred_time: '', message: defaultMessage ?? '', code: getCode(), consent: false, website: '',
    },
  });

  const country = useWatch({ control, name: 'country' });
  const [failedMessage, setFailedMessage] = useState<string | null>(null);
  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    setFailedMessage(null);
    const payload: LeadPayload = {
      source: SOURCE[variant],
      full_name: v.full_name,
      email: v.email,
      phone: v.phone || undefined,
      country: v.country || undefined,
      service_id: v.service_id ? Number(v.service_id) : undefined,
      project_location: v.project_location || undefined,
      budget_range: v.budget_range || undefined,
      investment_interest: v.investment_interest || undefined,
      preferred_meeting_at: isMeeting && v.preferred_date ? `${v.preferred_date}T${v.preferred_time || '10:00'}` : undefined,
      message: v.message || undefined,
      locale,
      consent: v.consent,
      privacy_version: site.forms.privacy_version,
      page_url: window.location.href.slice(0, 480),
      utm: getUtm(),
      code: v.code?.trim() || undefined,
      website: v.website ?? '',
    };
    try {
      const res = await api.post<Wrapped<{ reference: string; message: string }>>('leads', payload, locale);
      setResult(res.data);
      onSuccess?.(res.data.reference);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        let mapped = false;
        Object.entries(e.errors).forEach(([field, msgs]) => {
          const name = (field === 'preferred_meeting_at' ? 'preferred_date' : field) as keyof Values;
          if (name in schema.shape) {
            setError(name, { message: msgs[0] });
            mapped = true;
          }
        });
        if (!mapped) setFormError(e.message);
      } else if (e instanceof ApiError && e.status === 429) {
        setFormError(t('forms.errors.tooMany'));
      } else {
        setFormError(t('forms.errors.generic'));
        // The server could not take the request: let the visitor send the same text on WhatsApp instead of losing it.
        const service = site.navigation.services.find((s) => s.id === Number(v.service_id))?.title;
        setFailedMessage([t(`forms.submit.${variant}`), service, v.full_name, v.email, v.phone, v.project_location, [v.preferred_date, v.preferred_time].filter(Boolean).join(' '), v.message].filter(Boolean).join('\n'));
      }
    }
  });

  if (result) {
    return (
      <SuccessPanel
        title={t(`forms.success.${variant}`)}
        body={result.message || t('forms.success.body')}
        reference={result.reference}
        referenceLabel={t('forms.reference')}
      >
        <ContactActions />
      </SuccessPanel>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  const opt = t('forms.optional');
  const grid = compact ? 'grid gap-7' : 'grid gap-7 sm:grid-cols-2 sm:gap-x-8';

  return (
    <form onSubmit={onSubmit} noValidate className="relative">
      <Honeypot {...register('website')} />
      <div className={grid}>
        <TextField id={id('name')} label={t('forms.fullName')} autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
        <TextField id={id('email')} type="email" label={t('forms.email')} autoComplete="email" dir="ltr" error={errors.email?.message} {...register('email')} />
        {isInvestor && (
          <SelectField id={id('country')} label={t('forms.country')} autoComplete="country" error={errors.country?.message} {...register('country')}>
            <option value="">{t('forms.selectCountry')}</option>
            <optgroup label="—">{countries.priority.map((c) => <option key={`p-${c.code}`} value={c.code}>{c.name}</option>)}</optgroup>
            <optgroup label="A–Z">{countries.all.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</optgroup>
          </SelectField>
        )}
        <Controller name="phone" control={control} render={({ field }) => (
          <PhoneField id={id('phone')} label={t('forms.phone')} optional={needsPhone ? undefined : opt} country={country} error={errors.phone?.message} {...field} />
        )} />
        {!isInvestor && (
          <SelectField id={id('service')} label={t('forms.service')} optional={variant === 'quote' ? undefined : opt} error={errors.service_id?.message} {...register('service_id')}>
            <option value="">{t('forms.selectService')}</option>
            {site.navigation.services.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
            <option value="">{t('forms.otherService')}</option>
          </SelectField>
        )}
        {!isInvestor && !isMeeting && (
          <Controller name="project_location" control={control} render={({ field }) => (
            <CityField id={id('location')} label={t('forms.projectLocation')} optional={opt} error={errors.project_location?.message} value={field.value ?? ''} onChange={field.onChange} />
          )} />
        )}
        {isMeeting && (
          <>
            <TextField id={id('date')} type="date" label={t('forms.preferredDate')} min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
              error={errors.preferred_date?.message} {...register('preferred_date')} />
            <TextField id={id('time')} type="time" label={t('forms.preferredTime')} step={900} error={errors.preferred_time?.message} {...register('preferred_time')} />
          </>
        )}
        {budgets.length > 0 && (
          <SelectField id={id('budget')} label={isInvestor || isMeeting ? t('forms.investmentBudget') : t('forms.budget')} optional={opt} {...register('budget_range')}>
            <option value="">{t('forms.selectBudget')}</option>
            {budgets.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </SelectField>
        )}
        {(isInvestor || isMeeting) && site.forms.investment_interests.length > 0 && (
          <SelectField id={id('interest')} label={t('forms.investmentInterest')} optional={opt} {...register('investment_interest')}>
            <option value="">{t('forms.selectInterest')}</option>
            {site.forms.investment_interests.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </SelectField>
        )}
        {variant === 'quote' && <TextField id={id('code')} label={t('forms.code')} optional={opt} dir="ltr" autoComplete="off" maxLength={40} error={errors.code?.message} {...register('code')} />}
        <TextAreaField id={id('message')} label={t('forms.message')} className={compact ? '' : 'sm:col-span-2'}
          optional={variant === 'quote' || variant === 'contact' ? undefined : opt}
          placeholder={t(`forms.messagePlaceholder.${variant}`)} error={errors.message?.message} {...register('message')} />
      </div>
      <div className="mt-8">
        <ConsentField id={id('consent')} error={errors.consent?.message} {...register('consent')} />
      </div>
      {formError && <p className="mt-6 border-s-2 border-[#ffb4a2] ps-3 text-[15px] text-[#ffb4a2]" role="alert">{formError}</p>}
      {failedMessage && <a href={whatsappLink(site.contact.whatsapp, failedMessage)} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4">{t('forms.sendWhatsApp')}</a>}
      <button type="submit" disabled={isSubmitting} className="btn-primary mt-9 w-full sm:w-auto">
        {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {isSubmitting ? t('forms.sending') : t(`forms.submit.${variant}`)}
        {!isSubmitting && <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />}
      </button>
    </form>
  );
}
