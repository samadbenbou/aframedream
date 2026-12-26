import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarClock } from 'lucide-react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '../context';
import { chooseCookies, useCookieChoice } from '../cookies';
import { BookingForm } from '../forms/BookingForm';
import { LeadForm } from '../forms/LeadForm';
import { BookingCalendar, calendlyEmbed } from '../investment/BookingCalendar';
import { useBookingDays } from '../pages/BookingPage';
import { Modal } from './Modal';

/** "Book a meeting", the same on every page: our own agenda when it is open (a request form when it is full), otherwise the owner's Calendly, otherwise the request form. */
export default function MeetingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('site');
  return (
    <Modal open={open} onClose={onClose} size="lg" labelledBy="meeting-title">
      <div className="p-5 pt-14 sm:p-10">
        <h2 id="meeting-title" className="h3">{t('booking.title')}</h2>
        <p className="mb-7 mt-3 max-w-xl text-base leading-relaxed text-mist/90">{t('booking.subtitle')}</p>
        <MeetingChoices />
      </div>
    </Modal>
  );
}

function MeetingChoices() {
  const { t } = useTranslation('site');
  const { site, locale } = useSite();
  const cookies = useCookieChoice();
  const { booking_open: ours, booking_url: url } = site.contact;
  const days = useBookingDays(undefined, !!ours);
  const [byForm, setByForm] = useState(false);

  if (ours && days.isLoading) return <Skeleton className="h-96" />;
  if (days.data?.open && Object.keys(days.data.days).length > 0) return <BookingForm data={days.data} />;

  const embeds = !ours && !!url && !!calendlyEmbed(url, locale);
  if (!embeds || byForm) {
    return (
      <>
        {embeds && <button type="button" onClick={() => setByForm(false)} className="btn-outline mb-8">{t('meeting.showCalendar')}</button>}
        <LeadForm variant="meeting" compact />
      </>
    );
  }
  const form = <button type="button" onClick={() => setByForm(true)} className="btn-outline">{t('meeting.byForm')}</button>;
  if (cookies !== 'all') {
    return (
      <div className="glass p-6 sm:p-8">
        <CalendarClock className="h-7 w-7 text-glow" strokeWidth={1.4} aria-hidden="true" />
        <p className="mt-4 max-w-lg text-base leading-relaxed">{t('meeting.calendly')}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => chooseCookies('all')} className="btn-primary">{t('meeting.showCalendar')}</button>
          {form}
        </div>
      </div>
    );
  }
  return <><BookingCalendar url={url} /><div className="mt-6">{form}</div></>;
}
