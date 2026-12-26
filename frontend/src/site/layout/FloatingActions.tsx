import { CalendarClock, MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { WhatsAppIcon } from '@/components/icons/Social';
import { useSite } from '../context';
import { whatsappLink } from '../utils';

/** Buttons fixed on every page: book a meeting (bottom start), WhatsApp and live chat (bottom end). Mirrored in RTL. */
export function FloatingActions({ chatOpen, unread }: { chatOpen: boolean; unread: number }) {
  const { t } = useTranslation('site');
  const { site, openChat, openMeeting } = useSite();
  // Above the cookie banner on small screens; beside it on large ones.
  const bottom = 'bottom-[calc(1.25rem+var(--cookie-banner,0px))] lg:bottom-5';
  return (<>
    <button type="button" onClick={openMeeting}
      className={clsx('fixed start-5 z-40 h-14 items-center gap-2.5 rounded-full border border-white/25 bg-ink/75 ps-5 pe-6 text-base font-medium text-mist shadow-xl backdrop-blur-xl transition-colors hover:bg-ink print:hidden', bottom, chatOpen ? 'hidden sm:flex' : 'flex')}>
      <CalendarClock className="h-5 w-5 text-glow" strokeWidth={1.6} aria-hidden="true" />{t('booking.title')}
    </button>
    {!chatOpen && <div className={clsx('fixed end-5 z-40 flex flex-col items-end gap-3 print:hidden', bottom)}>
      <a href={whatsappLink(site.contact.whatsapp, t('whatsapp.defaultMessage'))} target="_blank" rel="noopener noreferrer"
        className="glass-blur flex h-13 w-13 items-center justify-center rounded-full text-mist transition-colors hover:bg-ink/70"
        aria-label={t('cta.whatsappUs')}>
        <WhatsAppIcon className="h-5 w-5" />
      </a>
      {!site.offline && <button type="button" onClick={openChat}
        className="relative flex h-14 items-center gap-2 rounded-full bg-glow ps-5 pe-6 text-base font-medium text-ink shadow-xl transition-colors hover:bg-white"
        aria-label={t('chat.open')}>
        <MessageCircle className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        <span className="hidden sm:inline">{t('chat.launcher')}</span>
        {unread > 0 && (
          <span className="absolute -top-1 -end-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-mist px-1 text-[13px] font-medium text-ink" aria-label={t('chat.unread', { count: unread })}>{unread}</span>
        )}
      </button>}
    </div>}
  </>);
}
