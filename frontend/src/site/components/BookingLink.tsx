import { CalendarClock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { useSite } from '../context';

/** Opens the "book a meeting" dialog. */
export function BookingLink({ className }: { className?: string }) {
  const { t } = useTranslation('site');
  const { openMeeting } = useSite();
  return (
    <button type="button" onClick={openMeeting} className={clsx('btn-outline', className)}>
      <CalendarClock className="h-4 w-4 shrink-0 text-glow" aria-hidden="true" />{t('booking.title')}
    </button>
  );
}
