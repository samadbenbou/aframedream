import { useId, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Download, FileText, LoaderCircle, Lock } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { formatDate, LOCALE_META, LOCALES, type Locale } from '@/lib/locales';
import type { GuideRequestPayload, GuideRequestResult, Wrapped } from '@/lib/types';
import { useSite } from '../context';
import { usePage } from '../api';
import { getCode, getUtm, text } from '../utils';
import { Honeypot, SelectField, TextAreaField, TextField } from './Field';
import { ConsentField } from './Consent';
import { SuccessPanel } from './Success';
import { countryOptions } from './countries';
import { ContactActions } from '../components/ContactActions';

const PHONE = /^[+()0-9\s.\-]{6,24}$/;

function formatSize(bytes: number) {
  if (!bytes) return '';
  return bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

/**
 * Investment-guide request: creates an investor lead, then returns a temporary, single-purpose download link.
 * The permanent PDF location is never exposed.
 */
export function GuideForm({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const uid = useId();
  const done = usePage('guide').data?.sections?.success?.content;
  const [result, setResult] = useState<GuideRequestResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const countries = useMemo(() => countryOptions(locale), [locale]);

  const schema = useMemo(() => {
    const req = t('forms.errors.required');
    return z.object({
      full_name: z.string().trim().min(2, req).max(120),
      email: z.string().trim().min(1, req).email(t('forms.errors.email')).max(190),
      phone: z.string().trim().min(1, req).regex(PHONE, t('forms.errors.phone')),
      country: z.string().min(1, req),
      locale: z.enum(['fr', 'ar', 'en', 'es']),
      budget_range: z.string().optional(),
      investment_interest: z.string().optional(),
      message: z.string().max(5000).optional(),
      send_email: z.boolean().optional(),
      consent: z.boolean().refine((v) => v === true, t('forms.errors.consent')),
      website: z.string().optional(),
    });
  }, [t]);
  type Values = z.infer<typeof schema>;

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: '', email: '', phone: '', country: '', locale, budget_range: '', investment_interest: '', message: '', send_email: true, consent: false, website: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    const payload: GuideRequestPayload = {
      full_name: v.full_name, email: v.email, phone: v.phone, country: v.country, locale: v.locale as Locale,
      budget_range: v.budget_range || undefined, investment_interest: v.investment_interest || undefined, message: v.message || undefined,
      consent: v.consent, privacy_version: site.forms.privacy_version, send_email: !!v.send_email,
      page_url: window.location.href.slice(0, 480), utm: getUtm(), code: getCode() || undefined, website: v.website ?? '',
    };
    try {
      const res = await api.post<Wrapped<GuideRequestResult>>('investment-guide/request', payload, locale);
      setResult(res.data);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        let mapped = false;
        Object.entries(e.errors).forEach(([field, msgs]) => {
          if (field in schema.shape) { setError(field as keyof Values, { message: msgs[0] }); mapped = true; }
        });
        if (!mapped) setFormError(e.message);
      } else if (e instanceof ApiError && e.status === 429) {
        setFormError(t('forms.errors.tooMany'));
      } else {
        setFormError(t('forms.errors.generic'));
      }
    }
  });

  if (result) {
    return (
      <SuccessPanel
        title={text(done, 'title', t('guide.successTitle'))}
        body={result.download_url ? text(done, 'body', t('guide.successBody')) : text(done, 'unavailable', t('guide.noGuideYet'))}
        reference={result.reference}
        referenceLabel={t('forms.reference')}
      >
        {result.download_url ? (
          <div className="w-full">
            <a href={result.download_url} className="btn-primary" download>
              <Download className="h-4 w-4" aria-hidden="true" /> {text(done, 'cta_primary', t('guide.downloadNow'))}
            </a>
            {result.guide && (
              <p className="mt-4 flex items-center gap-2 text-[13px] text-mist/90">
                <FileText className="h-4 w-4" aria-hidden="true" />
                {result.guide.title} · PDF {formatSize(result.guide.size)} · {LOCALE_META[result.guide.locale]?.label}
              </p>
            )}
            {result.expires_at && (
              <p className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-mist/90">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t('guide.expires', { date: formatDate(result.expires_at, locale, { dateStyle: 'medium', timeStyle: 'short' }), count: result.max_downloads })}
              </p>
            )}
            {result.emailed && <p className="mt-2 text-[13px] text-mist/90">{t('guide.emailed')}</p>}
          </div>
        ) : (
          <ContactActions whatsappMessage={t('whatsapp.investmentMessage')} />
        )}
      </SuccessPanel>
    );
  }

  const id = (n: string) => `${uid}-${n}`;
  const opt = t('forms.optional');
  const grid = compact ? 'grid gap-6 sm:grid-cols-2 sm:gap-x-7' : 'grid gap-7 sm:grid-cols-2 sm:gap-x-8';

  return (
    <form onSubmit={onSubmit} noValidate className="relative">
      <Honeypot {...register('website')} />
      <div className={grid}>
        <TextField id={id('name')} label={t('forms.fullName')} autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
        <TextField id={id('email')} type="email" dir="ltr" label={t('forms.email')} autoComplete="email" error={errors.email?.message} {...register('email')} />
        <TextField id={id('phone')} type="tel" dir="ltr" label={t('forms.phone')} autoComplete="tel" placeholder="+212 6…" error={errors.phone?.message} {...register('phone')} />
        <SelectField id={id('country')} label={t('forms.country')} autoComplete="country" error={errors.country?.message} {...register('country')}>
          <option value="">{t('forms.selectCountry')}</option>
          <optgroup label="—">{countries.priority.map((c) => <option key={`p-${c.code}`} value={c.code}>{c.name}</option>)}</optgroup>
          <optgroup label="A–Z">{countries.all.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</optgroup>
        </SelectField>
        <SelectField id={id('locale')} label={t('forms.preferredLanguage')} error={errors.locale?.message} {...register('locale')}>
          {LOCALES.map((l) => <option key={l} value={l}>{LOCALE_META[l].label}</option>)}
        </SelectField>
        {site.forms.budget_options.length > 0 && (
          <SelectField id={id('budget')} label={t('forms.investmentBudget')} optional={opt} {...register('budget_range')}>
            <option value="">{t('forms.selectBudget')}</option>
            {site.forms.budget_options.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </SelectField>
        )}
        {site.forms.investment_interests.length > 0 && (
          <SelectField id={id('interest')} label={t('forms.investmentInterest')} optional={opt} className={site.forms.budget_options.length ? 'sm:col-span-2' : ''} {...register('investment_interest')}>
            <option value="">{t('forms.selectInterest')}</option>
            {site.forms.investment_interests.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
          </SelectField>
        )}
        <TextAreaField id={id('message')} label={t('forms.message')} optional={opt} rows={3} className="sm:col-span-2" {...register('message')} />
      </div>
      <div className="mt-7 space-y-4">
        <div className="flex items-start gap-3">
          <input id={id('send')} type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-glow" {...register('send_email')} />
          <label htmlFor={id('send')} className="text-[15px] text-mist/90">{t('guide.emailMeLink')}</label>
        </div>
        <ConsentField id={id('consent')} error={errors.consent?.message} {...register('consent')} />
      </div>
      {formError && <p className="mt-6 border-s-2 border-[#ffb4a2] ps-3 text-[15px] text-[#ffb4a2]" role="alert">{formError}</p>}
      <button type="submit" disabled={isSubmitting} className="btn-primary mt-8 w-full sm:w-auto">
        {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        {isSubmitting ? t('forms.sending') : t('guide.submit')}
      </button>
      <p className="mt-5 text-[13px] leading-relaxed text-mist/90">{t('guide.note')}</p>
    </form>
  );
}
