import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CalendarPlus, LoaderCircle, Video } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { PublicAppointment, Wrapped } from '@/lib/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { usePath, useSite } from '../context';
import { useRegisterAlternates } from '../hooks';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { CopyLinkButton } from '../components/CopyLinkButton';
import { SlotPicker, slotDay, slotTime } from '../components/SlotPicker';
import { EmptyState, ErrorState } from '../components/States';
import { useBookingDays } from './BookingPage';

const TIME_ZONE = 'Africa/Casablanca';

/** One appointment, for the visitor who holds its address. */
export default function AppointmentPage() {
  const { slug: token = '' } = useParams();
  const { t } = useTranslation('site');
  const { locale } = useSite();
  const path = usePath();
  const qc = useQueryClient();
  const [mode, setMode] = useState<'view' | 'move' | 'cancel'>('view');
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  useRegisterAlternates({ fr: token, ar: token, en: token, es: token });
  const key = ['appointment', token];
  const q = useQuery({ queryKey: key, staleTime: 0, refetchInterval: 60_000, queryFn: () => api.get<Wrapped<PublicAppointment>>(`booking/${token}`).then((r) => r.data) });
  const days = useBookingDays(token, mode === 'move');
  const change = useMutation({
    mutationFn: (v: { move?: string }) => api.post<Wrapped<PublicAppointment>>(`booking/${token}/${v.move ? 'move' : 'cancel'}`, v.move ? { starts_at: v.move } : {}, locale),
    onSuccess: (r) => { qc.setQueryData(key, r.data); setMode('view'); setSlot(null); },
    onError: (e) => { if (e instanceof ApiError && [409, 422].includes(e.status)) { setSlot(null); void qc.invalidateQueries({ queryKey: ['booking'] }); void q.refetch(); } },
  });
  const a = q.data;
  const missing = q.error instanceof ApiError && q.error.status === 404;
  const error = change.error ? (change.error instanceof ApiError && [409, 422].includes(change.error.status) ? Object.values(change.error.errors)[0]?.[0] ?? change.error.message : t('forms.errors.generic')) : null;
  const free = days.data && Object.keys(days.data.days).length > 0;
  return (
    <>
      <Seo title={t('booking.yours')} noindex />
      <PageHero title={t(a?.status === 'cancelled' ? 'booking.cancelled' : 'booking.yours')} subtitle={a?.reference} crumbs={[{ label: t('booking.title'), to: path('booking') }, { label: a?.reference ?? '…' }]} compact />
      <section className="pb-24 pt-4 sm:pb-32">
        <div className="container-arch max-w-3xl">
          {q.isLoading ? <Skeleton className="h-72" /> : missing ? <EmptyState title={t('booking.notFound')} body={t('support.notFoundBody')} action={<Link to={path('booking')} className="btn-primary">{t('booking.title')}</Link>} /> : !a ? <ErrorState onRetry={() => q.refetch()} /> : (
            <PhotoPanel className="p-6 sm:p-10">
              <p className={a.status === 'cancelled' ? 'h3 line-through opacity-70' : 'h3'}><span className="inline-block first-letter:uppercase">{slotDay(a.starts_at, locale, TIME_ZONE)}</span></p>
              <p className="mt-2 text-xl"><bdi dir="ltr">{slotTime(a.starts_at, locale, TIME_ZONE)} – {slotTime(a.ends_at, locale, TIME_ZONE)}</bdi></p>
              <p className="mt-1 text-[15px] text-mist-dim">{t('booking.timezone')}</p>
              {a.status === 'booked' && <dl className="mt-7 space-y-3 text-base">
                <div className="flex flex-wrap gap-x-3"><dt className="text-mist-dim">{t(`booking.places.${a.place}`)}</dt>{a.place !== 'site' && <dd>{a.place !== 'video' ? <bdi>{a.where}</bdi> : !a.video_link && t('booking.linkLater')}</dd>}</div>
                {a.with && <div className="flex flex-wrap gap-x-3"><dt className="text-mist-dim">{t('booking.with')}</dt><dd><bdi>{a.with}</bdi></dd></div>}
              </dl>}
              {a.status === 'booked' && a.video_link && new Date(a.ends_at) > new Date() && <div className="mt-7">
                <a href={a.video_link} target="_blank" rel="noopener noreferrer" className="btn-primary"><Video className="h-4 w-4" aria-hidden="true" />{t('booking.join')}</a>
                <p className="mt-3 max-w-lg text-[15px] text-mist-dim">{t('booking.joinHelp')}</p>
              </div>}
              {error && <p className="mt-6 text-[15px] font-medium text-[#ffb4a2]" role="alert">{error}</p>}
              {mode === 'view' && <div className="mt-9 flex flex-wrap gap-3">
                {a.status === 'booked' && a.can_change && <>
                  <a href={`/api/v1/booking/${token}/calendar.ics`} className={a.video_link ? 'btn-outline' : 'btn-primary'}><CalendarPlus className="h-4 w-4" aria-hidden="true" />{t('booking.addToCalendar')}</a>
                  <button type="button" className="btn-outline" onClick={() => { change.reset(); setMode('move'); }}>{t('booking.move')}</button>
                  <button type="button" className="btn-outline" onClick={() => { change.reset(); setMode('cancel'); }}>{t('booking.cancel')}</button>
                  <CopyLinkButton path={path('booking', token)} />
                </>}
                {(a.status === 'cancelled' || !a.can_change) && <Link to={path('booking')} className="btn-primary">{t('booking.another')}</Link>}
              </div>}
              {mode === 'move' && <div className="mt-10 border-t border-white/15 pt-8">
                <h2 className="h4 mb-6">{t('booking.newTime')}</h2>
                {days.isLoading ? <Skeleton className="h-48" /> : free ? <SlotPicker data={days.data!} day={day} value={slot} onDay={(d) => { setDay(d); setSlot(null); }} onChange={setSlot} /> : <p className="text-base text-mist-dim">{t('booking.full')}</p>}
                <div className="mt-8 flex flex-wrap gap-3">
                  <button type="button" disabled={!slot || change.isPending} className="btn-primary" onClick={() => change.mutate({ move: slot! })}>{change.isPending && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{t('booking.confirmMove')}</button>
                  <button type="button" className="btn-outline" onClick={() => setMode('view')}>{t('booking.back')}</button>
                </div>
              </div>}
              {mode === 'cancel' && <div className="mt-10 border-t border-white/15 pt-8">
                <h2 className="h4 mb-6">{t('booking.cancelTitle')}</h2>
                <div className="flex flex-wrap gap-3">
                  <button type="button" disabled={change.isPending} className="btn-primary" onClick={() => change.mutate({})}>{change.isPending && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}{t('booking.confirmCancel')}</button>
                  <button type="button" className="btn-outline" onClick={() => setMode('view')}>{t('booking.back')}</button>
                </div>
              </div>}
            </PhotoPanel>
          )}
        </div>
      </section>
    </>
  );
}
