import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { ArrowRight, CalendarClock, LoaderCircle, Video } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { PAGE_SEGMENTS } from '@/lib/locales';
import { isPhone } from '@/lib/phone';
import type { BookingDays, BookingPlace, BookingTopic, Wrapped } from '@/lib/types';
import { usePath, useSite } from '../context';
import { getCode, getUtm } from '../utils';
import { SlotPicker, slotDay, slotTime, visitorZone } from '../components/SlotPicker';
import { CopyLinkButton } from '../components/CopyLinkButton';
import { Honeypot, PhoneField, TextAreaField, TextField } from './Field';
import { ConsentField } from './Consent';
import { SuccessPanel } from './Success';

const TOPICS: BookingTopic[] = ['project', 'investment'];
type Booked = { reference: string; token: string | null; video_link?: string | null; emailed?: boolean };

/** Like an online calendar: first the time, then who you are. */
export function BookingForm({ data }: { data: BookingDays }) {
  const { t } = useTranslation('site');
  const { locale, site } = useSite();
  const path = usePath();
  const qc = useQueryClient();
  const uid = useId();
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [slotError, setSlotError] = useState<string>();
  const [place, setPlace] = useState<BookingPlace>(data.places.includes('video') ? 'video' : data.places[0]);
  const onInvestment = useLocation().pathname.split('/')[2] === PAGE_SEGMENTS.investment[locale];
  const [topic, setTopic] = useState<BookingTopic>(onInvestment ? 'investment' : 'project');
  const summary = useRef<HTMLDivElement>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState<(Booked & { at: string }) | null>(null);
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
      const res = await api.post<Wrapped<Booked>>('booking', {
        ...v, message: v.message || undefined, code: v.code || undefined, starts_at: slot, place, topic, locale, privacy_version: site.forms.privacy_version, page_url: window.location.href.slice(0, 480), utm: getUtm(),
      }, locale);
      setDone({ ...res.data, at: slot });
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        const fields = Object.entries(e.errors);
        fields.filter(([f]) => f in schema.shape).forEach(([f, m]) => setError(f as keyof Values, { message: m[0] }));
        if (e.errors.starts_at) { setSlotError(e.errors.starts_at[0]); setSlot(null); void qc.invalidateQueries({ queryKey: ['booking'] }); }
        if (!fields.some(([f]) => f in schema.shape || f === 'starts_at')) setFormError(e.message);
      } else setFormError(t(e instanceof ApiError && e.status === 429 ? 'forms.errors.tooMany' : 'forms.errors.generic'));
    }
  });

  if (done) {
    const page = done.token ? path('booking', done.token) : null;
    return (
      <SuccessPanel title={t('booking.done')} body={`${slotDay(done.at, locale, data.timezone)}, ${slotTime(done.at, locale, data.timezone)}. ${t(done.emailed ? 'booking.emailed' : 'booking.keepLink')}`} reference={done.reference} referenceLabel={t('forms.reference')}>
        {done.video_link && <p className="mb-1 flex w-full items-start gap-2.5 text-base text-mist/90"><Video className="mt-0.5 h-5 w-5 shrink-0 text-glow" aria-hidden="true" />{t('booking.videoReady')}</p>}
        {page && <><Link to={page} className="btn-primary">{t('booking.open')}</Link><CopyLinkButton path={page} /></>}
      </SuccessPanel>
    );
  }
  const id = (n: string) => `${uid}-${n}`;
  const pick = (iso: string) => {
    setSlot(iso);
    setSlotError(undefined);
    requestAnimationFrame(() => { summary.current?.focus({ preventScroll: true }); summary.current?.scrollIntoView({ block: 'nearest' }); });
  };
  if (!slot) {
    return (
      <div>
        <h2 className="h4 mb-5">{t('booking.when')}</h2>
        <SlotPicker data={data} day={day} value={null} onDay={setDay} onChange={pick} error={slotError} />
      </div>
    );
  }
  const zone = visitorZone(slot, data.timezone);
  return (
    <form noValidate className="relative" onSubmit={(e) => void send(e)}>
      <Honeypot {...register('website')} />
      <div ref={summary} tabIndex={-1} className="glass flex flex-wrap items-center gap-x-5 gap-y-4 p-5 outline-none">
        <CalendarClock className="h-7 w-7 shrink-0 text-glow" strokeWidth={1.4} aria-hidden="true" />
        <div className="min-w-0 flex-1 basis-52">
          <p className="text-[17px] font-medium"><span className="inline-block first-letter:uppercase">{slotDay(slot, locale, data.timezone)}</span> · <bdi dir="ltr">{slotTime(slot, locale, data.timezone)}</bdi></p>
          <p className="mt-0.5 text-[15px] text-mist/85">{t('booking.duration', { n: data.duration })}{zone && <> · {t('booking.yourTime', { time: slotTime(slot, locale, zone) })}</>}</p>
        </div>
        <button type="button" onClick={() => { setSlot(null); }} className="btn-outline">{t('booking.changeTime')}</button>
      </div>
      <h2 className="h4 mb-4 mt-9">{t('booking.about')}</h2>
      <Choices label={t('booking.about')} options={TOPICS} value={topic} onChange={setTopic} text={(x) => t(`booking.topics.${x}`)} />
      <h2 className="h4 mb-4 mt-9">{t('booking.how')}</h2>
      <Choices label={t('booking.how')} options={data.places} value={place} onChange={setPlace} text={(x) => t(`booking.places.${x}`)} />
      <h2 className="h4 mb-5 mt-9">{t('booking.you')}</h2>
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

function Choices<T extends string>({ label, options, value, onChange, text }: { label: string; options: T[]; value: T; onChange: (v: T) => void; text: (v: T) => ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2.5">
      {options.map((x) => <button key={x} type="button" role="radio" aria-checked={x === value} onClick={() => onChange(x)} className={clsx('min-h-11 rounded-full border px-5 text-base transition-colors', x === value ? 'border-glow bg-glow font-medium text-ink' : 'border-white/20 text-mist hover:border-white/50')}>{text(x)}</button>)}
    </div>
  );
}
