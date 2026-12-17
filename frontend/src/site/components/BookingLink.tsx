import { CalendarClock, ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { useSite } from '../context';

/** Optional shortcut to the owner's online scheduling page (Settings → Contact → booking URL). Hidden when unset. */
export function BookingLink({ className }: { className?: string }) {
  const { t } = useTranslation('site');
  const { site } = useSite();
  const url = site.contact.booking_url;
  if (!url) return null;
  return (
    <p className={clsx('flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-charcoal-soft', className)}>
      <CalendarClock className="h-4 w-4 shrink-0 text-taupe" aria-hidden="true" />
      <span>{t('contact.bookingPrefer')}</span>
      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-taupe underline decoration-sage/60 underline-offset-4 hover:text-charcoal">
        {t('contact.bookingOpen')}<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </p>
  );
}
