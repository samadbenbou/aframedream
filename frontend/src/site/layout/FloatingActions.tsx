import { MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { WhatsAppIcon } from '@/components/icons/Social';
import { useSite } from '../context';
import { whatsappLink } from '../utils';

/** Floating WhatsApp + live-chat launchers (bottom end corner, mirrored in RTL). */
export function FloatingActions({ chatOpen, unread }: { chatOpen: boolean; unread: number }) {
  const { t } = useTranslation('site');
  const { site, openChat } = useSite();
  if (chatOpen) return null;
  return (
    <div className="fixed bottom-5 end-5 z-40 flex flex-col items-end gap-3 print:hidden">
      <a href={whatsappLink(site.contact.whatsapp, t('whatsapp.defaultMessage'))} target="_blank" rel="noopener noreferrer"
        className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-ivory text-charcoal shadow-[0_10px_30px_-12px_rgba(48,46,42,0.45)] transition-colors hover:bg-charcoal hover:text-ivory"
        aria-label={t('cta.whatsappUs')}>
        <WhatsAppIcon className="h-5 w-5" />
      </a>
      {!site.offline && <button type="button" onClick={openChat}
        className="relative flex h-14 items-center gap-2 rounded-full bg-charcoal ps-5 pe-6 text-[13px] font-medium text-ivory shadow-[0_14px_34px_-14px_rgba(48,46,42,0.7)] transition-colors hover:bg-taupe"
        aria-label={t('chat.open')}>
        <MessageCircle className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
        <span className="hidden sm:inline">{t('chat.launcher')}</span>
        {unread > 0 && (
          <span className="absolute -top-1 -end-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-sage px-1 text-[11px] font-semibold text-charcoal" aria-label={t('chat.unread', { count: unread })}>{unread}</span>
        )}
      </button>}
    </div>
  );
}
