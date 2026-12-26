import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/api';
import type { BookingDays, Wrapped } from '@/lib/types';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '../context';
import { Seo } from '../components/Seo';
import { PageHero } from '../components/PageHero';
import { PhotoPanel } from '../components/PhotoPanel';
import { ContactActions } from '../components/ContactActions';
import { BookingLink } from '../components/BookingLink';
import { ErrorState } from '../components/States';
import { BookingForm } from '../forms/BookingForm';

export const useBookingDays = (moving?: string, enabled = true) => useQuery({
  queryKey: ['booking', moving ?? ''], enabled, staleTime: 30_000, queryFn: () => api.get<Wrapped<BookingDays>>('booking', { moving }).then((r) => r.data),
});

export default function BookingPage() {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const q = useBookingDays();
  const free = q.data?.open && Object.keys(q.data.days).length > 0;
  return (
    <>
      <Seo title={t('booking.title')} description={t('booking.subtitle')} />
      <PageHero title={t('booking.title')} subtitle={t('booking.subtitle')} crumbs={[{ label: t('booking.title') }]} compact />
      <section className="pb-24 pt-6 sm:pb-32">
        <div className="container-arch grid gap-12 lg:grid-cols-12">
          <PhotoPanel className="p-5 sm:p-10 lg:col-span-8">
            {q.isLoading ? <Skeleton className="h-96" /> : q.isError ? <ErrorState onRetry={() => q.refetch()} /> : free ? <BookingForm data={q.data!} /> : (
              <div>
                {/* Without our own agenda, the dialog offers the owner's Calendly or a request form. */}
                <h2 className="h3">{t(q.data?.open ? 'booking.full' : 'booking.when')}</h2>
                <p className="mb-8 mt-3 text-base text-mist/90">{t(q.data?.open ? 'booking.closedBody' : 'contact.meetingSubtitle')}</p>
                {!site.contact.booking_open && <BookingLink className="mb-8" />}
                <div className="flex flex-wrap gap-3"><ContactActions /></div>
              </div>
            )}
          </PhotoPanel>
          {free && <aside className="lg:col-span-4">
            <h2 className="h4">{t('booking.duration', { n: q.data!.duration })}</h2>
            <p className="mb-6 mt-3 text-base text-mist-dim">{t('booking.aside')}</p>
            <div className="flex flex-wrap gap-3"><ContactActions /></div>
          </aside>}
        </div>
      </section>
    </>
  );
}
