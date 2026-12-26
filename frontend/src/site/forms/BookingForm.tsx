import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { isPhone } from '@/lib/phone';
import type { BookingDays, Wrapped } from '@/lib/types';
import { usePath, useSite } from '../context';
import { getCode, getUtm } from '../utils';
import { SlotPicker, slotDay, slotTime } from '../components/SlotPicker';
import { CopyLinkButton } from '../components/CopyLinkButton';
import { Honeypot, PhoneField, TextAreaField, TextField } from './Field';
import { ConsentField } from './Consent';
import { SuccessPanel } from './Success';

export function BookingForm({ data }: { data: BookingDays }) {
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const path = usePath();
  const qc = useQueryClient();
  const uid = useId();
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string>();
  const [place, setPlace] = useState(data.places[0]);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; token: string | null; at: string } | null>(null);
  const schema = useMemo(() => {
    const req = t('forms.errors.required');
    return z.object({
      full_name: z.string().trim().min(2, req).max(120),
      email: z.string().trim().min(1, req).email(t('forms.errors.email')).max(190),
      phone: z.string().trim().min(1, req).refine(isPhone, t('forms.errors.phone')),
      message: z.string().max(5000),
      code: z.string().max(40),
      consent: z.boolean().refine((v) => v === true, t('forms.errors.consent')),
      website: z.string().optional(),
    });
  }, [t]);
  type Values = z.infer<typeof schema>;
  const { register, control, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema), defaultValues: { full_name: '', email: '', phone: '', message: '', code: getCode(), consent: false, website: '' },
  });
  const send = handleSubmit(async (v) => {
    setFormError(null);
    if (!slot) return;
    try {
      const res = await api.post<Wrapped<{ reference: string; token: string | null }>>('booking', {
        ...v, message: v.message || undefined, code: v.code || undefined, starts_at: slot, place, locale, privacy_version: site.forms.privacy_version, page_url: window.location.href.slice(0, 480), utm: getUtm(),
      }, locale);
      setDone({ ...res.data, at: slot });
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        const fields = Object.entries(e.errors);
        fields.filter(([f]) => f in schema.shape).forEach(([f, m]) => setError(f as keyof Values, { message: m[0] }));
        if (e.errors.starts_at) { setSlotError(e.errors.starts_at[0]); setSlot(null); document.getElementById(`${uid}-when`)?.scrollIntoView({ block: 'center' }); void qc.invalidateQueries({ queryKey: ['booking'] }); }
        if (!fields.some(([f]) => f in schema.shape || f === 'starts_at')) setFormError(e.message);
      } else setFormError(t(e instanceof ApiError && e.status === 429 ? 'forms.errors.tooMany' : 'forms.errors.generic'));
    }
  });

  if (done) {
    const page = done.token ? path('booking', done.token) : null;
    return (
      <SuccessPanel title={t('booking.done')} body={`${slotDay(done.at, locale, data.timezone)}, ${slotTime(done.at, locale, data.timezone)}. ${t('booking.keepLink')}`} reference={done.reference} referenceLabel={t('forms.reference')}>
        {page && <><Link to={page} className="btn-primary">{t('booking.open')}</Link><CopyLinkButton path={page} /></>}
      </SuccessPanel>
    );
  }
  const id = (n: string) => `${uid}-${n}`;
  return (
    <form noValidate className="relative" onSubmit={(e) => { if (!slot) setSlotError(t('booking.chooseTime')); void send(e); }}>
      <Honeypot {...register('website')} />
      <h2 className="h3 mb-6" id={id('when')}>{t('booking.when')}</h2>
      <SlotPicker data={data} day={day} value={slot} onDay={(d) => { setDay(d); setSlot(null); }} onChange={(s) => { setSlot(s); setSlotError(undefined); }} error={slotError} />
      <h2 className="h3 mb-5 mt-12">{t('booking.how')}</h2>
      <div role="radiogroup" aria-label={t('booking.how')} className="flex flex-wrap gap-2.5">
        {data.places.map((p) => <button key={p} type="button" role="radio" aria-checked={p === place} onClick={() => setPlace(p)} className={clsx('min-h-11 rounded-full border px-5 text-base transition-colors', p === place ? 'border-glow bg-glow font-medium text-ink' : 'border-white/20 text-mist hover:border-white/50')}>{t(`booking.places.${p}`)}</button>)}
      </div>
      <h2 className="h3 mb-6 mt-12">{t('booking.you')}</h2>
      <div className="grid gap-7 sm:grid-cols-2 sm:gap-x-8">
        <TextField id={id('name')} label={t('forms.fullName')} autoComplete="name" error={errors.full_name?.message} {...register('full_name')} />
        <TextField id={id('email')} type="email" label={t('forms.email')} autoComplete="email" dir="ltr" error={errors.email?.message} {...register('email')} />
        <Controller name="phone" control={control} render={({ field }) => (
          <PhoneField id={id('phone')} label={t('forms.phone')} error={errors.phone?.message} {...field} />
        )} />
        <TextField id={id('code')} label={t('forms.code')} optional={t('forms.optional')} dir="ltr" autoComplete="off" maxLength={40} error={errors.code?.message} {...register('code')} />
        <TextAreaField id={id('message')} label={t('booking.subject')} optional={t('forms.optional')} className="sm:col-span-2" placeholder={t('booking.subjectPlaceholder')} error={errors.message?.message} {...register('message')} />
      </div>
      <div className="mt-8"><ConsentField id={id('consent')} error={errors.consent?.message} {...register('consent')} /></div>
      {formError && <p className="mt-6 border-s-2 border-[#ffb4a2] ps-3 text-[15px] text-[#ffb4a2]" role="alert">{formError}</p>}
      <button type="submit" disabled={isSubmitting} className="btn-primary mt-9 w-full sm:w-auto">
        {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{t(isSubmitting ? 'forms.sending' : 'booking.submit')}{!isSubmitting && <ArrowRight className="flip-rtl h-4 w-4" aria-hidden="true" />}
      </button>
    </form>
  );
}
