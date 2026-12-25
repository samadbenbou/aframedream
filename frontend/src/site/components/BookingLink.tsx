import { CalendarClock, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { usePath, useSite } from '../context';

/** Shortcut to pick a time: our own booking page when it is open, otherwise the owner's scheduling link. Hidden when there is neither. */
export function BookingLink({ className }: { className?: string }) {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const path = usePath();
  const { booking_url: url, booking_open: open } = site.contact;
  if (!url && !open) return null;
  const look = 'inline-flex items-center gap-1 font-medium text-mist-dim underline decoration-white/40 underline-offset-4 hover:text-mist';
  return (
    <p className={clsx('flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-mist-dim', className)}>
      <CalendarClock className="h-4 w-4 shrink-0 text-mist-dim" aria-hidden="true" />
      <span>{t('contact.bookingPrefer')}</span>
      {open ? <Link to={path('booking')} className={look}>{t('contact.bookingOpen')}</Link> : (
        <a href={url!} target="_blank" rel="noopener noreferrer" className={look}>{t('contact.bookingOpen')}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>
      )}
    </p>
  );
}
